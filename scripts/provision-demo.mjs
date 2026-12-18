import { randomBytes } from 'node:crypto';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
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
  ...Object.fromEntries(['elena','lucas','aisha','quang','mei','sofia','david','hana','omar']
    .map(tag => [tag, `${tag}@edupath-demo.example.com`])),
};
let file = '';
try { file = await readFile(credentials, 'utf8'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }

const rows = Object.entries(accounts).map(([account,email]) => ({
  account, email, password: file.match(new RegExp(`^${account.toUpperCase()}_PASSWORD=(.+)$`, 'm'))?.[1],
}));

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
      if (accounts[tag] !== user.email) {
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
  const pending = rows.filter(row => !tagged.has(row.account));
  for (const row of pending) row.password ??= `Ep-${randomBytes(18).toString('base64url')}!7`;

  await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
  await writeFile(credentials, rows.map(({account,email,password}) => {
    const prefix = account.toUpperCase();
    return `${prefix}_EMAIL=${email}\n` + (password ? `${prefix}_PASSWORD=${password}\n` : '');
  }).join(''), {mode: 0o600});
  await chmod(credentials, 0o600);

  for (const {account,email,password} of pending) {
    const {error} = await client.auth.admin.createUser({
      email, password, email_confirm: true, app_metadata: {edupath_demo: account},
    });
    if (error) throw new Error(`Could not provision the ${account} demo account.`);
  }
  console.log(`Created ${pending.length} demo accounts and preserved ${tagged.size} existing accounts. Credentials are in ~/.config/edupath/demo.env.`);
  if (rows.some(row => tagged.has(row.account) && !row.password))
    console.log('Some existing passwords were absent locally. Their Auth credentials were preserved.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
