#!/usr/bin/env node
import 'reflect-metadata';
import { CLIApplication, HelpCommand, ImportCommand, VersionCommand, GenerateCommand } from './cli';

async function bootstrap(): Promise<void> {
  const cliApplication = new CLIApplication();
  cliApplication.registerCommands([
    new HelpCommand(),
    new VersionCommand(),
    new ImportCommand(),
    new GenerateCommand()
  ]);

  await cliApplication.processCommand(process.argv);
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to execute CLI command', error);
  process.exitCode = 1;
});
