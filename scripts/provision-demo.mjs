import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const projectUrl = 'https://kyankpfoparmuufgdabl.supabase.co';
const adminKey = process.env.EDUPATH_SUPABASE_ADMIN_KEY;
if (!adminKey) {
  console.error('Set EDUPATH_SUPABASE_ADMIN_KEY locally to the EduPath project secret or service-role key.');
  process.exit(1);
}
const client = createClient(projectUrl, adminKey, { auth: { persistSession: false, autoRefreshToken: false } });
const privateDirectory = join(homedir(), '.config', 'edupath');
const credentials = join(privateDirectory, 'demo.env');
const accounts = {
  learner: 'hoc@edu.test',
  instructor: 'day@edu.test',
  elena: 'elena@edupath-demo.example.com',
  lucas: 'lucas@edupath-demo.example.com',
};
let file = '';
try { file = await readFile(credentials, 'utf8'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }

const rows = [];
for (const [account, email] of Object.entries(accounts)) {
  const match = file.match(new RegExp(`^${account.toUpperCase()}_PASSWORD=(.+)$`, 'm'));
  rows.push({ account, email, password: match?.[1] ?? `Ep-${randomBytes(18).toString('base64url')}!7` });
}
await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
await writeFile(credentials, rows.map(({ account,email,password }) =>
  `${account.toUpperCase()}_EMAIL=${email}\n${account.toUpperCase()}_PASSWORD=${password}\n`).join(''), { mode: 0o600 });

try {
  const known = new Map();
  const tagged = new Map();
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw new Error('Could not list EduPath Auth users. Check the project admin key.');
    for (const user of data.users) {
      if (rows.some(row => row.email === user.email)) known.set(user.email, user);
      const tag = user.app_metadata?.edupath_demo;
      if (!Object.hasOwn(accounts, tag ?? '')) continue;
      if (![accounts[tag], `${tag}@edupath-demo.example.com`].includes(user.email)) {
        throw new Error(`Unexpected address on the tagged ${tag} account. No credentials were replaced.`);
      }
      if (tagged.has(tag)) throw new Error(`Multiple Auth accounts are tagged ${tag}.`);
      tagged.set(tag, user);
    }
    if (data.users.length < 100) break;
  }
  for (const { account,email } of rows) {
    if (known.has(email) && known.get(email)?.id !== tagged.get(account)?.id)
      throw new Error(`An unrelated account already uses ${email}. No credentials were replaced.`);
  }
  for (const { account,email,password } of rows) {
    const previous = tagged.get(account);
    const attributes = { email, password, email_confirm: true, app_metadata: { edupath_demo: account } };
    const { error } = previous
      ? await client.auth.admin.updateUserById(previous.id, attributes)
      : await client.auth.admin.createUser(attributes);
    if (error) throw new Error(`Could not provision the ${account} demo account.`);
  }
  console.log('EduPath demo Auth accounts are ready. Credentials are in ~/.config/edupath/demo.env. Apply supabase/seed.sql next.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
