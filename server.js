// Website 1: the student portal server. It holds the data and answers requests.
const http = require('http');
const fs = require('fs');
const path = require('path');
// Only these files can be opened from the browser
const PAGES = { '/': 'login.html', '/login.html': 'login.html',
  '/register.html': 'register.html', '/home.html': 'home.html' };
const crypto = require('crypto');
const FIELDS = ['fullName', 'email', 'phone', 'city'];
// Keep only the profile fields, as trimmed text
const profileFrom = data => Object.fromEntries(
  FIELDS.map(f => [f, typeof data[f] === 'string' ? data[f].trim() : '']));
const profileError = p => !p.fullName ? 'Full name is required'
  : !/^\S+@\S+\.\S+$/.test(p.email) ? 'A valid email is required' : null;
const users = []; // kept in memory, cleared on restart
const hash = (password, salt) => crypto.scryptSync(password, salt, 32).toString('hex');
const students = [{ id: 1, name: 'Ravi', course: 'Python' }];

http.createServer((req, res) => {
  res.on('finish', () => console.log(req.method, req.url, '->', res.statusCode));

  // Allow a page from another address to call this API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();

  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };

  // Profile: send only safe details, never the password
  if (req.method === 'GET' && req.url.startsWith('/users/')) {
    const user = users.find(u => '/users/' + encodeURIComponent(u.username) === req.url);
    if (!user) return send(404, { error: 'User not found' });
    return send(200, { username: user.username, ...profileFrom(user), joined: user.joined });
  }

  // Edit profile: the password proves it is your account
  if ((req.method === 'PUT' || req.method === 'PATCH') && req.url.startsWith('/users/')) {
    const user = users.find(u => '/users/' + encodeURIComponent(u.username) === req.url);
    if (!user) return send(404, { error: 'User not found' });
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      let data;
      try { data = JSON.parse(body) || {}; } catch { return send(400, { error: 'Invalid JSON' }); }
      if (typeof data.password !== 'string' || hash(data.password, user.salt) !== user.password)
        return send(401, { error: 'Wrong password' });
      // PATCH keeps the old values for fields you leave out; PUT replaces them all
      const profile = profileFrom(req.method === 'PATCH' ? { ...user, ...data } : data);
      const problem = profileError(profile);
      if (problem) return send(400, { error: problem });
      Object.assign(user, profile);
      send(200, { message: 'Profile updated' });
    });
    return;
  }

  // Practice routes for 3xx and 5xx
  if (req.url === '/old-students') return res.writeHead(301, { Location: '/students' }).end();
  if (req.url === '/crash') return send(500, { error: 'Something broke on the server' });
  if (req.url === '/maintenance') return send(503, { error: 'Server is under maintenance' });

  if (req.method === 'POST' && (req.url === '/register' || req.url === '/login')) {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      let data;
      try { data = JSON.parse(body); } catch { return send(400, { error: 'Invalid JSON' }); }
      const { username, password } = data || {};
      if (typeof username !== 'string' || typeof password !== 'string' || !username || !password)
        return send(400, { error: 'Username and password are required' });
      const user = users.find(u => u.username === username);

      if (req.url === '/register') {
        if (user) return send(409, { error: 'Username already taken' });
        const profile = profileFrom(data);
        const problem = profileError(profile);
        if (problem) return send(400, { error: problem });
        const salt = crypto.randomBytes(16).toString('hex');
        users.push({ ...profile, username, joined: new Date().toDateString(), salt, password: hash(password, salt) });
        return send(201, { message: 'Registered ' + username });
      }

      if (!user || user.password !== hash(password, user.salt))
        return send(401, { error: 'Wrong username or password' });
      send(200, { message: 'Welcome ' + username });
    });
    return;
  }

  if (req.method === 'GET' && Object.hasOwn(PAGES, req.url)) {
    return fs.readFile(path.join(__dirname, PAGES[req.url]), (error, page) => {
      if (error) return send(404, { error: 'Page file missing' });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(page);
    });
  }

  if (req.url === '/students' && req.method === 'GET') return send(200, students);

  if (req.url === '/students' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        const { name, course = '' } = JSON.parse(body);
        if (!name) return send(400, { error: 'Name is required' });
        const student = { id: Math.max(0, ...students.map(s => s.id)) + 1, name, course };
        students.push(student);
        send(201, student);
      } catch {
        send(400, { error: 'Invalid JSON' });
      }
    });
    return;
  }

  // /students/1 means "the student with id 1"
  const match = req.url.match(/^\/students\/(\d+)$/);
  if (match && ['PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const index = students.findIndex(s => s.id === Number(match[1]));
    if (index === -1) return send(404, { error: 'Student not found' });

    if (req.method === 'DELETE') return send(200, students.splice(index, 1)[0]);

    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        // PATCH keeps what you leave out; PUT replaces everything
        const old = req.method === 'PATCH' ? students[index] : { course: '' };
        const { name, course } = { ...old, ...data };
        if (!name) return send(400, { error: 'Name is required' });
        students[index] = { id: students[index].id, name, course };
        send(200, students[index]);
      } catch {
        send(400, { error: 'Invalid JSON' });
      }
    });
    return;
  }

  send(404, { error: 'Not found' });
}).listen(3000, () => console.log('API running at http://localhost:3000'));
