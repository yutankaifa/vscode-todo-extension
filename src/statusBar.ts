import * as vscode from 'vscode';
import { TodoStorageManager } from './storage';
import { TodoItem } from './types';

/**
 * 状态栏管理器
 */
export class StatusBarManager {
  private statusBarItem: vscode.StatusBarItem;
  private storageManager: TodoStorageManager;
  private isVisible: boolean = true;

  constructor(storageManager: TodoStorageManager) {
    this.storageManager = storageManager;
    
    // 创建状态栏项
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Left,
      100
    );
    
    // 设置点击命令
    this.statusBarItem.command = 'todoExtension.showTodos';
    
    // 监听存储变化
    this.storageManager.onDidChangeTodos(() => {
      this.updateStatusBar();
    });
    
    // 初始化状态栏
    this.updateStatusBar();
  }

  /**
   * 更新状态栏显示
   */
  private updateStatusBar(): void {
    if (!this.isVisible) {
      this.statusBarItem.hide();
      return;
    }

    const todos = this.storageManager.getTodos();
    const pendingCount = todos.filter(todo => !todo.completed).length;
    const totalCount = todos.length;
    
    if (totalCount === 0) {
      this.statusBarItem.hide();
      return;
    }

    // 设置图标和文本
    const icon = pendingCount > 0 ? '$(checklist)' : '$(check)';
    const text = `${icon} ${pendingCount}/${totalCount}`;
    
    this.statusBarItem.text = text;
    this.statusBarItem.tooltip = this.createTooltip(todos, pendingCount, totalCount);
    
    // 根据待办事项数量设置颜色
    if (pendingCount === 0) {
      this.statusBarItem.color = new vscode.ThemeColor('charts.green');
    } else if (pendingCount <= 3) {
      this.statusBarItem.color = new vscode.ThemeColor('charts.yellow');
    } else {
      this.statusBarItem.color = new vscode.ThemeColor('charts.red');
    }
    
    this.statusBarItem.show();
  }

  /**
   * 创建工具提示
   */
  private createTooltip(todos: TodoItem[], pendingCount: number, totalCount: number): string {
    let tooltip = `待办事项: ${pendingCount} 未完成, ${totalCount - pendingCount} 已完成\n\n`;
    
    if (pendingCount > 0) {
      tooltip += '最近的未完成项:\n';
      const recentPending = todos
        .filter(todo => !todo.completed)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 3);
      
      recentPending.forEach((todo, index) => {
        const truncatedContent = todo.content.length > 30 
          ? todo.content.substring(0, 30) + '...' 
          : todo.content;
        tooltip += `${index + 1}. ${truncatedContent}\n`;
      });
      
      if (pendingCount > 3) {
        tooltip += `... 还有 ${pendingCount - 3} 项\n`;
      }
    } else {
      tooltip += '🎉 所有待办事项已完成！';
    }
    
    tooltip += '\n点击查看所有待办事项';
    
    return tooltip;
  }

  /**
   * 显示状态栏
   */
  show(): void {
    this.isVisible = true;
    this.updateStatusBar();
  }

  /**
   * 隐藏状态栏
   */
  hide(): void {
    this.isVisible = false;
    this.statusBarItem.hide();
  }

  /**
   * 切换状态栏显示
   */
  toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * 设置可见性
   */
  setVisible(visible: boolean): void {
    this.isVisible = visible;
    this.updateStatusBar();
  }

  /**
   * 获取可见性状态
   */
  getVisible(): boolean {
    return this.isVisible;
  }

  /**
   * 销毁状态栏项
   */
  dispose(): void {
    this.statusBarItem.dispose();
  }
}