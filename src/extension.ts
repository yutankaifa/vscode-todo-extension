import * as vscode from 'vscode';
import { TodoStorageManager } from './storage';
import { CommandManager } from './commands';
import { StatusBarManager } from './statusBar';
import { COMMANDS, VIEWS, CONTEXT_KEYS } from './types';

/**
 * 扩展激活函数
 */
export function activate(context: vscode.ExtensionContext) {
  console.log('Todo Extension is now active!');

  // 初始化存储管理器
  const storageManager = new TodoStorageManager(context);

  // 初始化命令管理器
  new CommandManager(context, storageManager);

  // 初始化状态栏管理器
  const statusBarManager = new StatusBarManager(storageManager);

  // 注册所有命令
  const commands = [
    // 核心命令
    // vscode.commands.registerCommand(COMMANDS.ADD_TODO, () => commandManager.addTodoCommand()),
    // vscode.commands.registerCommand(COMMANDS.SHOW_TODOS, () => commandManager.showTodosCommand()),
    // vscode.commands.registerCommand(COMMANDS.DELETE_TODO, (todoId?: string) => {
    //   if (todoId) {commandManager.deleteTodoCommand(todoId);}
    // }), 
    // vscode.commands.registerCommand(COMMANDS.EDIT_TODO, (todoId?: string) => {
    //   if (todoId) {commandManager.editTodoCommand(todoId);}
    // }),
    // vscode.commands.registerCommand(COMMANDS.MARK_COMPLETE, (todoId?: string) => {
    //   if (todoId) {commandManager.markCompleteCommand(todoId);}
    // }),
    // vscode.commands.registerCommand(COMMANDS.JUMP_TO_CODE, (todoId?: string) => {
    //   if (todoId) {commandManager.jumpToCodeCommand(todoId);}
    // }),
    // vscode.commands.registerCommand(COMMANDS.REFRESH, () => commandManager.refreshCommand()),

    // 状态栏相关命令
    vscode.commands.registerCommand('todoExtension.toggleStatusBar', () => {
      statusBarManager.toggle();
    }),

    // 批量操作命令
    vscode.commands.registerCommand('todoExtension.markAllComplete', async () => {
      const todos = storageManager.getTodos().filter(todo => !todo.completed);
      if (todos.length === 0) {
        vscode.window.showInformationMessage('没有未完成的待办事项');
        return;
      }

      const result = await vscode.window.showWarningMessage(
        `确定要标记所有 ${todos.length} 个待办事项为已完成吗？`,
        '确定',
        '取消'
      );

      if (result === '确定') {
        todos.forEach(todo => {
          storageManager.updateTodo(todo.id, { completed: true });
        });
        vscode.window.showInformationMessage(`已标记 ${todos.length} 个待办事项为已完成`);
      }
    }),

    vscode.commands.registerCommand('todoExtension.clearCompleted', async () => {
      const completedTodos = storageManager.getTodos().filter(todo => todo.completed);
      if (completedTodos.length === 0) {
        vscode.window.showInformationMessage('没有已完成的待办事项需要清理');
        return;
      }

      const result = await vscode.window.showWarningMessage(
        `确定要删除所有 ${completedTodos.length} 个已完成的待办事项吗？`,
        '确定',
        '取消'
      );

      if (result === '确定') {
        completedTodos.forEach(todo => {
          storageManager.deleteTodo(todo.id);
        });
        vscode.window.showInformationMessage(`已删除 ${completedTodos.length} 个已完成的待办事项`);
      }
    }),

    // 导入导出命令
    vscode.commands.registerCommand('todoExtension.exportTodos', async () => {
      const todos = storageManager.getTodos();
      if (todos.length === 0) {
        vscode.window.showInformationMessage('没有待办事项可以导出');
        return;
      }

      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file('todos.json'),
        filters: {
          'JSON Files': ['json']
        }
      });

      if (uri) {
        try {
          await storageManager.exportTodos(uri.fsPath);
          vscode.window.showInformationMessage(`已导出 ${todos.length} 个待办事项到 ${uri.fsPath}`);
        } catch (error) {
          vscode.window.showErrorMessage(`导出失败: ${error}`);
        }
      }
    }),

    vscode.commands.registerCommand('todoExtension.importTodos', async () => {
      const uris = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: {
          'JSON Files': ['json']
        }
      });

      if (uris && uris.length > 0) {
        try {
          const importedCount = await storageManager.importTodos(uris[0].fsPath);
          vscode.window.showInformationMessage(`已导入 ${importedCount} 个待办事项`);
        } catch (error) {
          vscode.window.showErrorMessage(`导入失败: ${error}`);
        }
      }
    })
  ];

  // 注册配置变化监听
  const configurationChangeListener = vscode.workspace.onDidChangeConfiguration(event => {
    if (event.affectsConfiguration('todoExtension')) {
      const config = vscode.workspace.getConfiguration('todoExtension');
      const showStatusBar = config.get<boolean>('showStatusBar', true);
      statusBarManager.setVisible(showStatusBar);
    }
  });

  // 注册文件变化监听（可选：当文件被删除时清理相关待办事项）
  const fileWatcher = vscode.workspace.createFileSystemWatcher('**/*');
  const fileDeleteListener = fileWatcher.onDidDelete(uri => {
    const todos = storageManager.getTodos();
    const todosToDelete = todos.filter(todo => todo.filePath === uri.fsPath);
    
    if (todosToDelete.length > 0) {
      todosToDelete.forEach(todo => {
        storageManager.deleteTodo(todo.id);
      });
      vscode.window.showInformationMessage(
        `文件 ${uri.fsPath} 已删除，相关的 ${todosToDelete.length} 个待办事项也已清理`
      );
    }
  });

  // 设置上下文键
  const updateContextKeys = () => {
    const todos = storageManager.getTodos();
    const hasTodos = todos.length > 0;
    const hasCompletedTodos = todos.some(todo => todo.completed);
    const hasPendingTodos = todos.some(todo => !todo.completed);
    
    vscode.commands.executeCommand('setContext', CONTEXT_KEYS.HAS_TODOS, hasTodos);
    vscode.commands.executeCommand('setContext', CONTEXT_KEYS.HAS_COMPLETED_TODOS, hasCompletedTodos);
    vscode.commands.executeCommand('setContext', CONTEXT_KEYS.HAS_PENDING_TODOS, hasPendingTodos);
  };

  // 初始化上下文键
  updateContextKeys();

  // 监听待办事项变化以更新上下文键
  storageManager.onDidChangeTodos(updateContextKeys);

  // 将所有资源添加到上下文中以便清理
  context.subscriptions.push(
    ...commands,
    statusBarManager,
    configurationChangeListener,
    fileWatcher,
    fileDeleteListener
  );

  // 显示激活消息
  const todos = storageManager.getTodos();
  if (todos.length > 0) {
    const pendingCount = todos.filter(todo => !todo.completed).length;
    vscode.window.showInformationMessage(
      `Todo Extension 已激活！当前有 ${pendingCount} 个未完成的待办事项`
    );
  }
}

/**
 * 扩展停用函数
 */
export function deactivate() {
  console.log('Todo Extension is now deactivated!');
}