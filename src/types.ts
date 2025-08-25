import * as vscode from 'vscode';

/**
 * 待办事项接口定义
 */
export interface TodoItem {
  /** 唯一标识符 */
  id: string;
  /** 待办事项内容 */
  content: string;
  /** 文件路径 */
  filePath: string;
  /** 行号 */
  lineNumber: number;
  /** 列号 */
  columnNumber: number;
  /** 创建时间 */
  createdAt: Date;
  /** 是否完成 */
  completed: boolean;
  /** 优先级 */
  priority: TodoPriority;
  /** 标签 */
  tags?: string[];
  /** 备注 */
  note?: string;
}

/**
 * 优先级枚举
 */
export enum TodoPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

/**
 * 扩展配置接口
 */
export interface TodoExtensionConfig {
  /** 最大待办事项数量 */
  maxItems: number;
  /** 是否显示状态栏 */
  showStatusBar: boolean;
  /** 默认优先级 */
  defaultPriority: TodoPriority;
  /** 自动保存间隔（毫秒） */
  autoSaveInterval: number;
}

/**
 * 存储键常量
 */
export const STORAGE_KEYS = {
  TODOS: 'todoExtension.todos',
  CONFIG: 'todoExtension.config'
} as const;

/**
 * 命令常量
 */
export const COMMANDS = {
  ADD_TODO: 'todoExtension.addTodo',
  SHOW_TODOS: 'todoExtension.showTodos',
  DELETE_TODO: 'todoExtension.deleteTodo',
  EDIT_TODO: 'todoExtension.editTodo',
  MARK_COMPLETE: 'todoExtension.markComplete',
  JUMP_TO_CODE: 'todoExtension.jumpToCode',
  REFRESH_TODOS: 'todoExtension.refreshTodos',
  REFRESH: 'todoExtension.refresh'
} as const;

/**
 * 视图常量
 */
export const VIEWS = {
  TODO_VIEW: 'todoExtension.todoView'
} as const;

/**
 * 上下文键常量
 */
export const CONTEXT_KEYS = {
  HAS_ITEMS: 'todoExtension.hasItems',
  HAS_TODOS: 'todoExtension.hasTodos',
  HAS_COMPLETED_TODOS: 'todoExtension.hasCompletedTodos',
  HAS_PENDING_TODOS: 'todoExtension.hasPendingTodos'
} as const;