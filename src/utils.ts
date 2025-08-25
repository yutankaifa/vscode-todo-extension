import * as vscode from 'vscode';
import { TodoItem, TodoPriority } from './types';

/**
 * 生成唯一ID
 */
export function generateId(): string {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

/**
 * 格式化日期
 */
export function formatDate(date: Date): string {
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * 获取优先级图标
 */
export function getPriorityIcon(priority: TodoPriority): string {
  switch (priority) {
    case TodoPriority.URGENT:
      return '🔴';
    case TodoPriority.HIGH:
      return '🟠';
    case TodoPriority.MEDIUM:
      return '🟡';
    case TodoPriority.LOW:
      return '🟢';
    default:
      return '⚪';
  }
}

/**
 * 获取优先级排序值
 */
export function getPrioritySortValue(priority: TodoPriority): number {
  switch (priority) {
    case TodoPriority.URGENT:
      return 4;
    case TodoPriority.HIGH:
      return 3;
    case TodoPriority.MEDIUM:
      return 2;
    case TodoPriority.LOW:
      return 1;
    default:
      return 0;
  }
}

/**
 * 截断文本
 */
export function truncateText(text: string, maxLength: number = 50): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength) + '...';
}

/**
 * 获取相对路径
 */
export function getRelativePath(filePath: string): string {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return filePath;
  }

  const workspaceRoot = workspaceFolders[0].uri.fsPath;
  if (filePath.startsWith(workspaceRoot)) {
    return filePath.substring(workspaceRoot.length + 1);
  }
  
  return filePath;
}

/**
 * 验证待办事项数据
 */
export function validateTodoItem(item: Partial<TodoItem>): string[] {
  const errors: string[] = [];
  
  if (!item.content || item.content.trim().length === 0) {
    errors.push('待办事项内容不能为空');
  }
  
  if (!item.filePath || item.filePath.trim().length === 0) {
    errors.push('文件路径不能为空');
  }
  
  if (typeof item.lineNumber !== 'number' || item.lineNumber < 0) {
    errors.push('行号必须是非负数');
  }
  
  if (typeof item.columnNumber !== 'number' || item.columnNumber < 0) {
    errors.push('列号必须是非负数');
  }
  
  return errors;
}

/**
 * 排序待办事项
 */
export function sortTodoItems(items: TodoItem[]): TodoItem[] {
  return items.sort((a, b) => {
    // 首先按完成状态排序（未完成的在前）
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    
    // 然后按优先级排序（高优先级在前）
    const priorityDiff = getPrioritySortValue(b.priority) - getPrioritySortValue(a.priority);
    if (priorityDiff !== 0) {
      return priorityDiff;
    }
    
    // 最后按创建时间排序（新的在前）
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}