import * as vscode from "vscode";
import { TodoStorageManager } from "./storage";
import { TodoItem, COMMANDS, TodoPriority } from "./types";
import { getRelativePath, truncateText } from "./utils";

/**
 * 命令管理器
 */
export class CommandManager {
  private storageManager: TodoStorageManager;
  private context: vscode.ExtensionContext;

  constructor(
    context: vscode.ExtensionContext,
    storageManager: TodoStorageManager
  ) {
    this.context = context;
    this.storageManager = storageManager;
    this.registerCommands();
  }

  /**
   * 注册所有命令
   */
  private registerCommands(): void {
    // 添加待办事项命令
    this.context.subscriptions.push(
      vscode.commands.registerCommand(COMMANDS.ADD_TODO, () =>
        this.addTodoCommand()
      )
    );

    // 显示待办事项命令
    this.context.subscriptions.push(
      vscode.commands.registerCommand(COMMANDS.SHOW_TODOS, () =>
        this.showTodosCommand()
      )
    );

    // 删除待办事项命令
    this.context.subscriptions.push(
      vscode.commands.registerCommand(COMMANDS.DELETE_TODO, (todoId: string) =>
        this.deleteTodoCommand(todoId)
      )
    );

    // 编辑待办事项命令
    this.context.subscriptions.push(
      vscode.commands.registerCommand(COMMANDS.EDIT_TODO, (todoId: string) =>
        this.editTodoCommand(todoId)
      )
    );

    // 标记完成命令
    this.context.subscriptions.push(
      vscode.commands.registerCommand(
        COMMANDS.MARK_COMPLETE,
        (todoId: string) => this.markCompleteCommand(todoId)
      )
    );

    // 跳转到代码命令
    this.context.subscriptions.push(
      vscode.commands.registerCommand(COMMANDS.JUMP_TO_CODE, (todoId: string) =>
        this.jumpToCodeCommand(todoId)
      )
    );

    // 刷新待办事项命令
    this.context.subscriptions.push(
      vscode.commands.registerCommand(COMMANDS.REFRESH_TODOS, () =>
        this.refreshTodosCommand()
      )
    );
  }

  /**
   * 添加待办事项命令
   */
  async addTodoCommand(): Promise<void> {
    try {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showErrorMessage("请先打开一个文件");
        return;
      }

      const selection = editor.selection;
      const selectedText = editor.document.getText(selection);

      if (!selectedText || selectedText.trim().length === 0) {
        vscode.window.showErrorMessage("请先选择要添加到待办中的文本");
        return;
      }

      // 获取文件信息
      const filePath = editor.document.uri.fsPath;
      const position = selection.start;
      const lineNumber = position.line;
      const columnNumber = position.character;

      // 让用户选择优先级
      const priorityItems: vscode.QuickPickItem[] = [
        {
          label: "🔴 紧急",
          description: "Urgent",
          detail: "需要立即处理的重要事项",
        },
        { label: "🟠 高", description: "High", detail: "重要且紧急的事项" },
        { label: "🟡 中", description: "Medium", detail: "一般重要性的事项" },
        { label: "🟢 低", description: "Low", detail: "不紧急的事项" },
      ];

      const selectedPriority = await vscode.window.showQuickPick(
        priorityItems,
        {
          placeHolder: "选择优先级",
          title: "设置待办事项优先级",
        }
      );

      if (!selectedPriority) {
        return; // 用户取消了选择
      }

      // 映射优先级
      let priority: TodoPriority;
      switch (selectedPriority.description) {
        case "Urgent":
          priority = TodoPriority.URGENT;
          break;
        case "High":
          priority = TodoPriority.HIGH;
          break;
        case "Medium":
          priority = TodoPriority.MEDIUM;
          break;
        case "Low":
          priority = TodoPriority.LOW;
          break;
        default:
          priority = TodoPriority.MEDIUM;
      }

      // 让用户输入备注（可选）
      const note = await vscode.window.showInputBox({
        prompt: "添加备注（可选）",
        placeHolder: "输入备注信息...",
      });

      // 创建待办事项
      const todoData = {
        content: selectedText.trim(),
        filePath,
        lineNumber,
        columnNumber,
        priority,
        note: note?.trim() || undefined,
      };

      const newTodo = await this.storageManager.addTodo(todoData);

      // 显示成功消息
      const relativePath = getRelativePath(filePath);
      const message = `已添加待办事项: "${truncateText(
        newTodo.content,
        30
      )}" (${relativePath}:${lineNumber + 1})`;
      vscode.window.showInformationMessage(message);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "添加待办事项失败";
      vscode.window.showErrorMessage(errorMessage);
    }
  }

  /**
   * 显示待办事项列表命令
   */
  async showTodosCommand(): Promise<void> {
    const todos = this.storageManager.getTodos();

    if (todos.length === 0) {
      const action = await vscode.window.showInformationMessage(
        "暂无待办事项",
        "添加待办事项"
      );
      if (action === "添加待办事项") {
        await this.addTodoCommand();
      }
      return;
    }

    // 分组待办事项
    const pendingTodos = todos.filter((todo) => !todo.completed);
    const completedTodos = todos.filter((todo) => todo.completed);

    // 创建快速选择项
    const quickPickItems: (vscode.QuickPickItem & {
      todo?: TodoItem;
      action?: string;
    })[] = [];

    // 添加分隔符
    if (pendingTodos.length > 0) {
      quickPickItems.push({
        label: `未完成 (${pendingTodos.length})`,
        kind: vscode.QuickPickItemKind.Separator,
      } as any);

      // 添加未完成的待办事项
      pendingTodos.forEach((todo) => {
        const relativePath = getRelativePath(todo.filePath);
        const priorityIcon = this.getPriorityIcon(todo.priority);

        quickPickItems.push({
          label: `⏳ ${priorityIcon} ${truncateText(todo.content, 50)}`,
          description: `${relativePath}:${todo.lineNumber + 1}`,
          detail: todo.note || "",
          buttons: [
            {
              iconPath: new vscode.ThemeIcon("check"),
              tooltip: "标记为完成",
            },
            {
              iconPath: new vscode.ThemeIcon("edit"),
              tooltip: "编辑",
            },
            {
              iconPath: new vscode.ThemeIcon("trash"),
              tooltip: "删除",
            },
          ],
          todo,
        } as any);
      });
    }

    // 添加已完成的待办事项
    if (completedTodos.length > 0) {
      quickPickItems.push({
        label: "",
        kind: vscode.QuickPickItemKind.Separator,
      } as any);

      quickPickItems.push({
        label: `已完成 (${completedTodos.length})`,
        kind: vscode.QuickPickItemKind.Separator,
      } as any);

      completedTodos.forEach((todo) => {
        const relativePath = getRelativePath(todo.filePath);
        const priorityIcon = this.getPriorityIcon(todo.priority);

        quickPickItems.push({
          label: `✅ ${priorityIcon} ${truncateText(todo.content, 50)}`,
          description: `${relativePath}:${todo.lineNumber + 1}`,
          detail: todo.note || "",
          // 修改已完成待办事项的按钮配置，添加编辑图标
          buttons: [
            {
              iconPath: new vscode.ThemeIcon("close"),
              tooltip: "标记为未完成",
            },
            {
              iconPath: new vscode.ThemeIcon("edit"),
              tooltip: "编辑",
            },
            {
              iconPath: new vscode.ThemeIcon("trash"),
              tooltip: "删除",
            },
          ],
          todo,
        } as any);
      });
    }

    const quickPick = vscode.window.createQuickPick();
    quickPick.items = quickPickItems;
    quickPick.placeholder = "选择待办事项或操作";
    quickPick.title = `待办事项列表 (${pendingTodos.length} 未完成, ${completedTodos.length} 已完成)`;
    quickPick.canSelectMany = false;

    // 修改选择事件处理逻辑
    quickPick.onDidChangeSelection(async (selection) => {
      if (selection[0]) {
        const item = selection[0] as any;
        console.log("item", item);

        if (item.todo) {
          quickPick.hide();
          // 直接跳转到代码，不再显示操作菜单
          await this.jumpToCodeCommand(item.todo.id);
        }
      }
    });

    // 处理按钮点击事件
    // 在按钮点击事件处理中添加编辑功能的处理
    quickPick.onDidTriggerItemButton(async (e) => {
      const item = e.item as any;
      const button = e.button;

      if (item.todo) {
        quickPick.hide();

        if (
          button.tooltip === "标记为完成" ||
          button.tooltip === "标记为未完成"
        ) {
          await this.markCompleteCommand(item.todo.id);
          await this.showTodosCommand(); // 重新显示列表
        } else if (button.tooltip === "编辑") {
          await this.editTodoCommand(item.todo.id);
          await this.showTodosCommand(); // 重新显示列表
        } else if (button.tooltip === "删除") {
          await this.deleteTodoCommand(item.todo.id);
          await this.showTodosCommand(); // 重新显示列表
        }
      }
    });

    quickPick.show();
  }

  /**
   * 显示待办事项操作菜单
   */
  private async showTodoActionsMenu(todo: TodoItem): Promise<void> {
    const actions = [
      { label: "$(go-to-file) 跳转到代码", action: "jump" },
      {
        label: todo.completed ? "$(close) 标记为未完成" : "$(check) 标记为完成",
        action: "toggle",
      },
      { label: "$(edit) 编辑", action: "edit" },
      { label: "$(trash) 删除", action: "delete" },
      { label: "$(arrow-left) 返回列表", action: "back" },
    ];

    const selected = await vscode.window.showQuickPick(actions, {
      placeHolder: `选择操作: ${truncateText(todo.content, 50)}`,
      title: "待办事项操作",
    });

    if (selected) {
      switch (selected.action) {
        case "jump":
          await this.jumpToCodeCommand(todo.id);
          break;
        case "toggle":
          await this.markCompleteCommand(todo.id);
          await this.showTodosCommand(); // 返回列表
          break;
        case "edit":
          await this.editTodoCommand(todo.id);
          await this.showTodosCommand(); // 返回列表
          break;
        case "delete":
          await this.deleteTodoCommand(todo.id);
          await this.showTodosCommand(); // 返回列表
          break;
        case "back":
          await this.showTodosCommand(); // 返回列表
          break;
      }
    }
  }

  /**
   * 删除待办事项命令
   */
  async deleteTodoCommand(todoId: string): Promise<void> {
    try {
      const todo = this.storageManager.getTodoById(todoId);
      if (!todo) {
        vscode.window.showErrorMessage("待办事项不存在");
        return;
      }

      const confirm = await vscode.window.showWarningMessage(
        `确定要删除待办事项 "${truncateText(todo.content, 30)}" 吗？`,
        { modal: true },
        "删除"
      );

      if (confirm === "删除") {
        const success = await this.storageManager.deleteTodo(todoId);
        if (success) {
          vscode.window.showInformationMessage("待办事项已删除");
        }
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "删除待办事项失败";
      vscode.window.showErrorMessage(errorMessage);
    }
  }

  /**
   * 编辑待办事项命令
   */
  async editTodoCommand(todoId: string): Promise<void> {
    try {
      const todo = this.storageManager.getTodoById(todoId);
      if (!todo) {
        vscode.window.showErrorMessage("待办事项不存在");
        return;
      }

      // 编辑内容
      const newContent = await vscode.window.showInputBox({
        prompt: "编辑待办事项内容",
        value: todo.content,
        validateInput: (value) => {
          if (!value || value.trim().length === 0) {
            return "内容不能为空";
          }
          return null;
        },
      });

      if (newContent === undefined) {
        return; // 用户取消了编辑
      }

      // 编辑备注
      const newNote = await vscode.window.showInputBox({
        prompt: "编辑备注（可选）",
        value: todo.note || "",
        placeHolder: "输入备注信息...",
      });

      if (newNote === undefined) {
        return; // 用户取消了编辑
      }

      // 更新待办事项
      await this.storageManager.updateTodo(todoId, {
        content: newContent.trim(),
        note: newNote.trim() || undefined,
      });

      vscode.window.showInformationMessage("待办事项已更新");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "编辑待办事项失败";
      vscode.window.showErrorMessage(errorMessage);
    }
  }

  /**
   * 标记完成命令
   */
  async markCompleteCommand(todoId: string): Promise<void> {
    try {
      const updatedTodo = await this.storageManager.toggleComplete(todoId);
      const status = updatedTodo.completed ? "已完成" : "未完成";
      vscode.window.showInformationMessage(`待办事项已标记为${status}`);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "更新待办事项状态失败";
      vscode.window.showErrorMessage(errorMessage);
    }
  }

  /**
   * 跳转到代码位置
   */
  async jumpToCodeCommand(todoId: string): Promise<void> {
    try {
      const todo = this.storageManager.getTodoById(todoId);
      if (!todo) {
        vscode.window.showErrorMessage("待办事项不存在");
        return;
      }

      // 打开文件
      const document = await vscode.workspace.openTextDocument(todo.filePath);
      const editor = await vscode.window.showTextDocument(document);

      // 跳转到指定位置
      const position = new vscode.Position(todo.lineNumber, todo.columnNumber);
      editor.selection = new vscode.Selection(position, position);
      editor.revealRange(
        new vscode.Range(position, position),
        vscode.TextEditorRevealType.InCenter
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "跳转到代码失败";
      vscode.window.showErrorMessage(errorMessage);
    }
  }

  /**
   * 刷新待办事项命令
   */
  private refreshTodosCommand(): void {
    // 触发视图刷新
    vscode.commands.executeCommand("todoExtension.todoView.refresh");
    vscode.window.showInformationMessage("待办事项已刷新");
  }

  /**
   * 刷新命令（别名）
   */
  refreshCommand(): void {
    this.refreshTodosCommand();
  }

  /**
   * 获取优先级图标
   */
  private getPriorityIcon(priority: TodoPriority): string {
    switch (priority) {
      case TodoPriority.URGENT:
        return "🔴";
      case TodoPriority.HIGH:
        return "🟠";
      case TodoPriority.MEDIUM:
        return "🟡";
      case TodoPriority.LOW:
        return "🟢";
      default:
        return "⚪";
    }
  }
}
