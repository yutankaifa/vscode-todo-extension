# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a VSCode extension called "Todo Extension" that allows developers to manage todo items directly within their code. The extension is written in TypeScript and follows the standard VSCode extension architecture.

## Development Commands

```bash
# Install dependencies
npm install

# Compile TypeScript to JavaScript
npm run compile

# Watch mode - automatically recompile on file changes
npm run watch

# Run ESLint for code linting
npm run lint

# Run tests
npm test

# Build extension for production
npm run vscode:prepublish
```

## Architecture

### Core Components

The extension follows a modular architecture with clear separation of concerns:

1. **TodoStorageManager** (`src/storage.ts`): Handles all data persistence using VSCode's storage API. Manages CRUD operations for todo items and emits events when todos change.

2. **CommandManager** (`src/commands.ts`): Centralizes all command implementations. Handles user interactions like adding, editing, deleting todos, and jumping to code locations.

3. **TodoTreeDataProvider** (`src/treeProvider.ts`): Implements the tree view for the sidebar panel. Supports grouping todos by file, priority, or status.

4. **StatusBarManager** (`src/statusBar.ts`): Manages the status bar item that displays todo count and provides quick access to the todo list.

5. **Types** (`src/types.ts`): Contains all TypeScript interfaces and constants including TodoItem interface, priority enums, and command/view identifiers.

### Data Flow

1. User actions trigger commands registered in `extension.ts`
2. Commands are handled by CommandManager which interacts with TodoStorageManager
3. TodoStorageManager persists data and emits change events
4. UI components (TreeDataProvider, StatusBarManager) listen to these events and update accordingly

### Todo Item Structure

```typescript
interface TodoItem {
  id: string;
  content: string;
  filePath: string;
  lineNumber: number;
  columnNumber: number;
  createdAt: Date;
  completed: boolean;
  priority: 'high' | 'medium' | 'low' | 'urgent';
  tags?: string[];
  note?: string;
}
```

## Key Extension Points

- **Activation**: Extension activates on startup (`onStartupFinished`)
- **Commands**: All commands are prefixed with `todoExtension.`
- **Views**: Main todo view ID is `todoExtension.todoView`
- **Configuration**: Settings under `todoExtension.*` namespace

## Testing Approach

The extension uses the standard VSCode test runner. Test files should be placed in the `out/test` directory after compilation.