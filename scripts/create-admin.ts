/**
 * Provisions the initial administrator.
 *
 * Non-interactive:  ADMIN_NAME="Jane" ADMIN_EMAIL=jane@company.com ADMIN_PASSWORD='...' npm run create-admin
 * Interactive:      npm run create-admin            (prompts; password input is hidden)
 * Reset password:   npm run create-admin -- --reset-password
 *
 * No default credentials exist anywhere in the codebase.
 */
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { ZodError } from 'zod';
import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { provisionAdmin } from '../src/modules/users/users.service';
import { AppError } from '../src/utils/AppError';

const resetPassword = process.argv.includes('--reset-password');

function ask(question: string, hidden = false): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, callback) {
      if (!muted) process.stdout.write(chunk);
      callback();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer.trim());
    });
    muted = hidden;
  });
}

async function main() {
  let name = process.env.ADMIN_NAME?.trim() ?? '';
  let email = process.env.ADMIN_EMAIL?.trim() ?? '';
  let password = process.env.ADMIN_PASSWORD ?? '';

  const interactive = !email || !password;
  if (interactive && !process.stdin.isTTY) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set when not running in an interactive terminal.');
  }

  if (!name) name = interactive ? (await ask('Admin name: ')) || 'Administrator' : 'Administrator';
  if (!email) email = await ask('Admin email: ');
  if (!password) {
    console.log('Password rules: at least 10 characters with an uppercase letter, a lowercase letter and a number.');
    password = await ask('Admin password: ', true);
    const confirm = await ask('Confirm password: ', true);
    if (password !== confirm) throw new Error('Passwords do not match.');
  }

  await connectDatabase();
  const { user, created } = await provisionAdmin({ name, email, password }, { resetPassword });
  console.log(created ? `Administrator created: ${user.email}` : `Password reset for administrator: ${user.email}`);
}

main()
  .catch((err: unknown) => {
    if (err instanceof ZodError) {
      console.error('Invalid input:\n' + err.issues.map((i) => `  - ${i.message}`).join('\n'));
    } else if (err instanceof AppError || err instanceof Error) {
      console.error(`Error: ${err.message}`);
    } else {
      console.error(err);
    }
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase().catch(() => undefined));
