#!/usr/bin/env node
import { Command } from 'commander';
import { loadCommands as loadGenerate } from './commands/generate'; 
import { loadCommands as loadInit } from './commands/init';

const program = new Command();

program
  .name('code-wizard')
  .description('A powerful CLI tool to auto-generate documentation using Gemini')
  .version('1.0.1');

// Load our commands into the program
loadGenerate(program);
loadInit(program);

// Parse the arguments (this triggers the action)
program.parse(process.argv);