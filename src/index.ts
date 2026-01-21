#!/usr/bin/env node
import { Command } from 'commander';
import { loadCommands } from './commands/generate'; // We import our specific command loader

const program = new Command();

program
  .name('code-wizard')
  .description('A powerful CLI tool to auto-generate documentation using Gemini')
  .version('1.0.0');

// Load our commands into the program
loadCommands(program);

// Parse the arguments (this triggers the action)
program.parse(process.argv);