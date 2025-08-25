import * as vscode from 'vscode';
import { TodoItem, TodoExtensionConfig, STORAGE_KEYS, TodoPriority } from './types';
import { generateId, validateTodoItem, sortTodoItems } from './utils';

/**
 * 待办事项存储管理器
 */
export class TodoStorageManager {
  private context: vscode.ExtensionContext;
  private todos: TodoItem[] = [];
  private config: TodoExtensionConfig;
  private onDidChangeTodosEmitter = new vscode.EventEmitter<TodoItem[]>();
  public readonly onDidChangeTodos = this.onDidChangeTodosEmitter.event;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.config = this.loadConfig();
    this.loadTodos();
  }

  /**
   * 加载配置
   */
  private loadConfig(): TodoExtensionConfig {
    const config = vscode.workspace.getConfiguration('todoExtension');
    return {
      maxItems: config.get<number>('maxItems', 100),
      showStatusBar: config.get<boolean>('showStatusBar', true),
      defaultPriority: TodoPriority.MEDIUM,
      autoSaveInterval: 5000
    };
  }

  /**
   * 加载待办事项
   */
  private loadTodos(): void {
    try {
      const storedTodos = this.context.globalState.get<TodoItem[]>(STORAGE_KEYS.TODOS, []);
      // 转换日期字符串为Date对象
      this.todos = storedTodos.map(todo => ({
        ...todo,
        createdAt: new Date(todo.createdAt)
      }));
      this.todos = sortTodoItems(this.todos);
    } catch (error) {
      console.error('加载待办事项失败:', error);
      this.todos = [];
    }
  }

  /**
   * 保存待办事项
   */
  private async saveTodos(): Promise<void> {
    try {
      await this.context.globalState.update(STORAGE_KEYS.TODOS, this.todos);
      this.onDidChangeTodosEmitter.fire([...this.todos]);
    } catch (error) {
      console.error('保存待办事项失败:', error);
      throw new Error('保存待办事项失败');
    }
  }

  /**
   * 获取所有待办事项
   */
  public getTodos(): TodoItem[] {
    return [...this.todos];
  }

  /**
   * 获取未完成的待办事项数量
   */
  public getPendingCount(): number {
    return this.todos.filter(todo => !todo.completed).length;
  }

  /**
   * 根据ID获取待办事项
   */
  public getTodoById(id: string): TodoItem | undefined {
    return this.todos.find(todo => todo.id === id);
  }

  /**
   * 添加待办事项
   */
  public async addTodo(todoData: Omit<TodoItem, 'id' | 'createdAt' | 'completed'>): Promise<TodoItem> {
    // 验证数据
    const errors = validateTodoItem(todoData);
    if (errors.length > 0) {
      throw new Error(`数据验证失败: ${errors.join(', ')}`);
    }

    // 检查是否超过最大数量限制
    if (this.todos.length >= this.config.maxItems) {
      throw new Error(`待办事项数量已达到上限 (${this.config.maxItems})`);
    }

    // 创建新的待办事项
    const newTodo: TodoItem = {
      id: generateId(),
      content: todoData.content,
      filePath: todoData.filePath,
      lineNumber: todoData.lineNumber,
      columnNumber: todoData.columnNumber,
      createdAt: new Date(),
      completed: false,
      priority: todoData.priority || this.config.defaultPriority,
      tags: todoData.tags || [],
      note: todoData.note
    };

    this.todos.unshift(newTodo);
    this.todos = sortTodoItems(this.todos);
    await this.saveTodos();

    return newTodo;
  }

  /**
   * 更新待办事项
   */
  public async updateTodo(id: string, updates: Partial<Omit<TodoItem, 'id' | 'createdAt'>>): Promise<TodoItem> {
    const index = this.todos.findIndex(todo => todo.id === id);
    if (index === -1) {
      throw new Error('待办事项不存在');
    }

    const updatedTodo = { ...this.todos[index], ...updates };
    
    // 验证更新后的数据
    const errors = validateTodoItem(updatedTodo);
    if (errors.length > 0) {
      throw new Error(`数据验证失败: ${errors.join(', ')}`);
    }

    this.todos[index] = updatedTodo;
    this.todos = sortTodoItems(this.todos);
    await this.saveTodos();

    return updatedTodo;
  }

  /**
   * 删除待办事项
   */
  public async deleteTodo(id: string): Promise<boolean> {
    const index = this.todos.findIndex(todo => todo.id === id);
    if (index === -1) {
      return false;
    }

    this.todos.splice(index, 1);
    await this.saveTodos();
    return true;
  }

  /**
   * 标记待办事项为完成/未完成
   */
  public async toggleComplete(id: string): Promise<TodoItem> {
    const todo = this.getTodoById(id);
    if (!todo) {
      throw new Error('待办事项不存在');
    }

    return await this.updateTodo(id, { completed: !todo.completed });
  }

  /**
   * 清除所有已完成的待办事项
   */
  public async clearCompleted(): Promise<number> {
    const completedCount = this.todos.filter(todo => todo.completed).length;
    this.todos = this.todos.filter(todo => !todo.completed);
    await this.saveTodos();
    return completedCount;
  }

  /**
   * 清除所有待办事项
   */
  public async clearAll(): Promise<number> {
    const count = this.todos.length;
    this.todos = [];
    await this.saveTodos();
    return count;
  }

  /**
   * 根据文件路径获取待办事项
   */
  public getTodosByFile(filePath: string): TodoItem[] {
    return this.todos.filter(todo => todo.filePath === filePath);
  }

  /**
   * 搜索待办事项
   */
  public searchTodos(query: string): TodoItem[] {
    const lowerQuery = query.toLowerCase();
    return this.todos.filter(todo => 
      todo.content.toLowerCase().includes(lowerQuery) ||
      todo.filePath.toLowerCase().includes(lowerQuery) ||
      (todo.note && todo.note.toLowerCase().includes(lowerQuery)) ||
      (todo.tags && todo.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
    );
  }

  /**
   * 获取配置
   */
  public getConfig(): TodoExtensionConfig {
    return { ...this.config };
  }

  /**
   * 更新配置
   */
  public updateConfig(newConfig: Partial<TodoExtensionConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * 导出待办事项到文件
   */
  async exportTodos(filePath?: string): Promise<void> {
    const todos = this.getTodos();
    const exportData = {
      version: '1.0.0',
      exportDate: new Date().toISOString(),
      todos: todos
    };
    
    // 这里可以实现具体的导出逻辑
    if (filePath) {
      console.log('Export to file:', filePath);
    }
    console.log('Export data:', exportData);
  }

  /**
   * 从JSON导入待办事项
   */
  public async importTodos(jsonData: string): Promise<number> {
    try {
      const importedTodos: TodoItem[] = JSON.parse(jsonData);
      
      // 验证导入的数据
      for (const todo of importedTodos) {
        const errors = validateTodoItem(todo);
        if (errors.length > 0) {
          throw new Error(`导入数据验证失败: ${errors.join(', ')}`);
        }
      }

      // 转换日期字符串为Date对象
      const processedTodos = importedTodos.map(todo => ({
        ...todo,
        createdAt: new Date(todo.createdAt)
      }));

      this.todos = [...this.todos, ...processedTodos];
      this.todos = sortTodoItems(this.todos);
      await this.saveTodos();

      return processedTodos.length;
    } catch (error) {
      throw new Error(`导入失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  /**
   * 释放资源
   */
  public dispose(): void {
    this.onDidChangeTodosEmitter.dispose();
  }
}