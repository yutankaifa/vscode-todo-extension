# VSCode 待办事项扩展

一个功能强大的 VSCode 扩展，帮助开发者在代码中管理待办事项。

## 功能特性

### 🎯 核心功能
- **右键添加待办事项**：选中代码后右键菜单添加到待办列表
- **侧边栏管理**：专用的待办事项面板，支持分组显示
- **代码跳转**：点击待办事项直接跳转到对应代码位置
- **状态栏计数**：实时显示待办事项数量
- **完整CRUD操作**：添加、编辑、删除、标记完成

### 📋 待办事项管理
- **优先级设置**：支持高、中、低三个优先级
- **标签系统**：为待办事项添加自定义标签
- **备注功能**：为每个待办事项添加详细说明
- **分组显示**：按文件、优先级或状态分组
- **搜索过滤**：快速查找特定待办事项

### 💾 数据管理
- **持久化存储**：数据自动保存到工作区
- **导入导出**：支持JSON格式的数据导入导出
- **批量操作**：一键标记所有完成或清理已完成项目

## 安装使用

### 开发环境安装
1. 克隆项目到本地
2. 安装依赖：`npm install`
3. 编译项目：`npm run compile`
4. 按 F5 启动调试模式

### 基本使用
1. **添加待办事项**：
   - 选中代码文本
   - 右键选择"添加到待办中"
   - 设置优先级和备注

2. **管理待办事项**：
   - 在侧边栏"待办事项"面板中查看所有项目
   - 点击项目跳转到对应代码位置
   - 右键项目进行编辑、删除或标记完成

3. **查看统计**：
   - 状态栏显示待办事项总数
   - 悬停查看最近的待办事项

## 命令列表

| 命令 | 描述 |
|------|------|
| `todoExtension.addTodo` | 添加待办事项 |
| `todoExtension.showTodos` | 显示待办事项列表 |
| `todoExtension.deleteTodo` | 删除待办事项 |
| `todoExtension.editTodo` | 编辑待办事项 |
| `todoExtension.markComplete` | 标记完成 |
| `todoExtension.jumpToCode` | 跳转到代码 |
| `todoExtension.refresh` | 刷新列表 |

## 配置选项

```json
{
  "todoExtension.maxItems": 100,
  "todoExtension.showStatusBar": true,
  "todoExtension.defaultPriority": "medium",
  "todoExtension.autoSave": true
}
```

## 技术架构

### 核心模块
- **TodoStorageManager**：数据存储和管理
- **CommandManager**：命令处理和用户交互
- **TodoTreeDataProvider**：侧边栏树形视图
- **StatusBarManager**：状态栏显示管理

### 数据结构
```typescript
interface TodoItem {
  id: string;
  content: string;
  filePath: string;
  lineNumber: number;
  columnNumber: number;
  createdAt: Date;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
  tags?: string[];
  note?: string;
}
```

## 开发脚本

```bash
# 编译 TypeScript
npm run compile

# 监听模式编译
npm run watch

# 代码检查
npm run lint

# 运行测试
npm test

# 打包扩展
npm run package
```

## 贡献指南

1. Fork 项目
2. 创建功能分支：`git checkout -b feature/new-feature`
3. 提交更改：`git commit -am 'Add new feature'`
4. 推送分支：`git push origin feature/new-feature`
5. 提交 Pull Request

## 许可证

MIT License

## 更新日志

### v0.0.1
- 初始版本发布
- 实现基础的待办事项管理功能
- 支持右键添加、侧边栏显示、代码跳转
- 添加状态栏计数显示
- 完整的CRUD操作支持