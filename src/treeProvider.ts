import * as vscode from 'vscode';
import * as path from 'path';
import { TodoItem, TodoPriority, VIEWS } from './types';
import { TodoStorageManager } from './storage';
import { getRelativePath, truncateText, formatDate, getPriorityIcon } from './utils';

/**
 * 待办事项树节点
 */
export class TodoTreeItem extends vscode.TreeItem {
  constructor(
    public readonly todo: TodoItem,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState
  ) {
    super(truncateText(todo.content, 40), collapsibleState);
    
    this.tooltip = this.createTooltip();
    this.description = this.createDescription();
    this.contextValue = 'todoItem';
    this.iconPath = this.getIconPath();
    
    // 设置命令，点击时跳转到代码
    this.command = {
      command: 'todoExtension.jumpToCode',
      title: 'Jump to Code',
      arguments: [todo.id]
    };
  }

  /**
   * 创建工具提示
   */
  private createTooltip(): string {
    const relativePath = getRelativePath(this.todo.filePath);
    const status = this.todo.completed ? '已完成' : '未完成';
    const priority = this.getPriorityText(this.todo.priority);
    
    let tooltip = `内容: ${this.todo.content}\n`;
    tooltip += `文件: ${relativePath}\n`;
    tooltip += `位置: 第${this.todo.lineNumber + 1}行, 第${this.todo.columnNumber + 1}列\n`;
    tooltip += `状态: ${status}\n`;
    tooltip += `优先级: ${priority}\n`;
    tooltip += `创建时间: ${formatDate(this.todo.createdAt)}`;
    
    if (this.todo.note) {
      tooltip += `\n备注: ${this.todo.note}`;
    }
    
    if (this.todo.tags && this.todo.tags.length > 0) {
      tooltip += `\n标签: ${this.todo.tags.join(', ')}`;
    }
    
    return tooltip;
  }

  /**
   * 创建描述文本
   */
  private createDescription(): string {
    const relativePath = getRelativePath(this.todo.filePath);
    const fileName = path.basename(relativePath);
    return `${fileName}:${this.todo.lineNumber + 1}`;
  }

  /**
   * 获取图标路径
   */
  private getIconPath(): vscode.ThemeIcon {
    if (this.todo.completed) {
      return new vscode.ThemeIcon('check', new vscode.ThemeColor('charts.green'));
    }
    
    switch (this.todo.priority) {
      case TodoPriority.URGENT:
        return new vscode.ThemeIcon('error', new vscode.ThemeColor('charts.red'));
      case TodoPriority.HIGH:
        return new vscode.ThemeIcon('warning', new vscode.ThemeColor('charts.orange'));
      case TodoPriority.MEDIUM:
        return new vscode.ThemeIcon('info', new vscode.ThemeColor('charts.yellow'));
      case TodoPriority.LOW:
        return new vscode.ThemeIcon('circle-outline', new vscode.ThemeColor('charts.blue'));
      default:
        return new vscode.ThemeIcon('circle-outline');
    }
  }

  /**
   * 获取优先级文本
   */
  private getPriorityText(priority: TodoPriority): string {
    switch (priority) {
      case TodoPriority.URGENT:
        return '紧急';
      case TodoPriority.HIGH:
        return '高';
      case TodoPriority.MEDIUM:
        return '中';
      case TodoPriority.LOW:
        return '低';
      default:
        return '未知';
    }
  }
}

/**
 * 分组树节点
 */
export class GroupTreeItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly todos: TodoItem[]
  ) {
    super(label, collapsibleState);
    this.tooltip = `${label} (${todos.length}项)`;
    this.description = `${todos.length}`;
    this.contextValue = 'todoGroup';
    this.iconPath = new vscode.ThemeIcon('folder');
  }
}

/**
 * 待办事项树数据提供器
 */
export class TodoTreeDataProvider implements vscode.TreeDataProvider<TodoTreeItem | GroupTreeItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<TodoTreeItem | GroupTreeItem | undefined | null | void> = new vscode.EventEmitter<TodoTreeItem | GroupTreeItem | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<TodoTreeItem | GroupTreeItem | undefined | null | void> = this._onDidChangeTreeData.event;

  private storageManager: TodoStorageManager;
  private groupBy: 'none' | 'file' | 'priority' | 'status' = 'none';

  constructor(storageManager: TodoStorageManager) {
    this.storageManager = storageManager;
    
    // 监听存储变化
    this.storageManager.onDidChangeTodos(() => {
      this.refresh();
    });
  }

  /**
   * 刷新树视图
   */
  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  /**
   * 设置分组方式
   */
  setGroupBy(groupBy: 'none' | 'file' | 'priority' | 'status'): void {
    this.groupBy = groupBy;
    this.refresh();
  }

  /**
   * 获取树项
   */
  getTreeItem(element: TodoTreeItem | GroupTreeItem): vscode.TreeItem {
    return element;
  }

  /**
   * 获取子项
   */
  getChildren(element?: TodoTreeItem | GroupTreeItem): Thenable<(TodoTreeItem | GroupTreeItem)[]> {
    if (!element) {
      // 根节点
      return Promise.resolve(this.getRootItems());
    } else if (element instanceof GroupTreeItem) {
      // 分组节点的子项
      return Promise.resolve(this.getTodoItems(element.todos));
    } else {
      // 待办事项节点没有子项
      return Promise.resolve([]);
    }
  }

  /**
   * 获取根节点项
   */
  private getRootItems(): (TodoTreeItem | GroupTreeItem)[] {
    const todos = this.storageManager.getTodos();
    
    if (todos.length === 0) {
      return [];
    }

    switch (this.groupBy) {
      case 'file':
        return this.groupByFile(todos);
      case 'priority':
        return this.groupByPriority(todos);
      case 'status':
        return this.groupByStatus(todos);
      default:
        return this.getTodoItems(todos);
    }
  }

  /**
   * 创建待办事项节点
   */
  private getTodoItems(todos: TodoItem[]): TodoTreeItem[] {
    return todos.map(todo => new TodoTreeItem(todo, vscode.TreeItemCollapsibleState.None));
  }

  /**
   * 按文件分组
   */
  private groupByFile(todos: TodoItem[]): GroupTreeItem[] {
    const groups = new Map<string, TodoItem[]>();
    
    todos.forEach(todo => {
      const relativePath = getRelativePath(todo.filePath);
      if (!groups.has(relativePath)) {
        groups.set(relativePath, []);
      }
      groups.get(relativePath)!.push(todo);
    });

    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([filePath, todoList]) => 
        new GroupTreeItem(
          path.basename(filePath),
          vscode.TreeItemCollapsibleState.Expanded,
          todoList
        )
      );
  }

  /**
   * 按优先级分组
   */
  private groupByPriority(todos: TodoItem[]): GroupTreeItem[] {
    const groups = new Map<TodoPriority, TodoItem[]>();
    
    todos.forEach(todo => {
      if (!groups.has(todo.priority)) {
        groups.set(todo.priority, []);
      }
      groups.get(todo.priority)!.push(todo);
    });

    const priorityOrder = [TodoPriority.URGENT, TodoPriority.HIGH, TodoPriority.MEDIUM, TodoPriority.LOW];
    
    return priorityOrder
      .filter(priority => groups.has(priority))
      .map(priority => {
        const todoList = groups.get(priority)!;
        const priorityIcon = getPriorityIcon(priority);
        const priorityText = this.getPriorityText(priority);
        
        return new GroupTreeItem(
          `${priorityIcon} ${priorityText}`,
          vscode.TreeItemCollapsibleState.Expanded,
          todoList
        );
      });
  }

  /**
   * 按状态分组
   */
  private groupByStatus(todos: TodoItem[]): GroupTreeItem[] {
    const pending = todos.filter(todo => !todo.completed);
    const completed = todos.filter(todo => todo.completed);
    
    const groups: GroupTreeItem[] = [];
    
    if (pending.length > 0) {
      groups.push(new GroupTreeItem(
        '⏳ 未完成',
        vscode.TreeItemCollapsibleState.Expanded,
        pending
      ));
    }
    
    if (completed.length > 0) {
      groups.push(new GroupTreeItem(
        '✅ 已完成',
        vscode.TreeItemCollapsibleState.Collapsed,
        completed
      ));
    }
    
    return groups;
  }

  /**
   * 获取优先级文本
   */
  private getPriorityText(priority: TodoPriority): string {
    switch (priority) {
      case TodoPriority.URGENT:
        return '紧急';
      case TodoPriority.HIGH:
        return '高优先级';
      case TodoPriority.MEDIUM:
        return '中优先级';
      case TodoPriority.LOW:
        return '低优先级';
      default:
        return '未知优先级';
    }
  }
}