// Demo app for the playground: a login page and a dashboard. No dependencies; grows as features need it.
import { createServer } from 'node:http';

const port = Number(process.env.PORT || 3100);
const user = process.env.ADMIN_USER || 'admin';
const password = process.env.ADMIN_PASSWORD || 'playground';
const COOKIE = 'playground_session';

/** @param {string} text */
const escape = (text) => text.replace(/[&<>"']/g, (char) => `&#${String(char.charCodeAt(0))};`);

/** @param {string} title @param {string} body */
const html = (title, body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title} · Playground</title></head>` +
  `<body><main>${body}</main></body></html>`;

const loginPage = (/** @type {boolean} */ failed) =>
  html(
    'Log in',
    `<h1>Log in</h1>
    ${failed ? '<p role="alert">Wrong username or password</p>' : ''}
    <form method="post" action="/login">
      <label>Username <input name="username" autocomplete="username"></label>
      <label>Password <input name="password" type="password" autocomplete="current-password"></label>
      <button type="submit">Log in</button>
    </form>`,
  );

const dashboard = () => html('Dashboard', `<h1>Welcome, ${escape(user)}</h1><nav><a href="/logout">Log out</a></nav>`);

/** @param {import('node:http').IncomingMessage} req */
const loggedIn = (req) => (req.headers.cookie ?? '').split(/;\s*/).includes(`${COOKIE}=1`);

/** @param {import('node:http').IncomingMessage} req */
async function readForm(req) {
  req.setEncoding('utf8');
  let body = '';
  for await (const chunk of req) {
    body += String(chunk);
    if (body.length > 10_000) throw new Error('Form too large');
  }
  return new URLSearchParams(body);
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${String(port)}`);
  /** @param {string} location @param {Record<string, string>} [headers] */
  const redirect = (location, headers = {}) => res.writeHead(303, { location, ...headers }).end();
  /** @param {string} page */
  const send = (page) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);

  if (url.pathname === '/health') return res.writeHead(200).end('ok');
  if (url.pathname === '/login' && req.method === 'POST') {
    return void readForm(req)
      .then((form) =>
        form.get('username') === user && form.get('password') === password
          ? redirect('/', { 'set-cookie': `${COOKIE}=1; HttpOnly; SameSite=Lax; Path=/` })
          : redirect('/login?error=1'),
      )
      .catch(() => res.writeHead(400).end('Bad request'));
  }
  if (url.pathname === '/login') return send(loginPage(url.searchParams.has('error')));
  if (url.pathname === '/logout') return redirect('/login', { 'set-cookie': `${COOKIE}=; Max-Age=0; Path=/` });
  if (url.pathname === '/') return loggedIn(req) ? send(dashboard()) : redirect('/login');
  return res.writeHead(404).end('Not found');
  // localhost only: the demo login has a documented default password.
}).listen(port, 'localhost', () => {
  console.log(`Playground app on http://localhost:${String(port)}`);
});
