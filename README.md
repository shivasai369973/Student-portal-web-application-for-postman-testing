# Student Portal Web Application

A Node.js student portal with HTML pages and a REST API that can be tested in Postman.

## Features

- Student registration
- Student login
- View registered student profiles
- Update profiles with PATCH or PUT
- Student CRUD API
- Redirect, server-error, and maintenance practice responses
- Browser CORS support for HTML pages hosted on another address

## Requirements

- Node.js 18 or newer
- npm
- Postman, optional

## Run the server

```powershell
cd "E:\testing\student portal - Copy"
npm install
npm start
```

The server runs at:

```text
http://localhost:3000
```

Open the pages:

```text
http://localhost:3000/register.html
http://localhost:3000/login.html
http://localhost:3000/home.html
```

The server uses only Node.js built-in modules. `npm install` is not required for dependencies, but it validates the npm project and creates/updates `package-lock.json`.

## Postman setup

1. Start `npm start`.
2. In Postman, create a new request.
3. Enter a URL beginning with `http://localhost:3000`.
4. Select the method.
5. For POST, PUT, and PATCH requests, open **Body**.
6. Select **raw** and **JSON**.
7. Paste the JSON body.
8. Click **Send**.

Postman does not enforce browser CORS rules, so it can call the localhost API directly.

## Registration

Method:

```text
POST
```

URL:

```text
http://localhost:3000/register
```

Body:

```json
{
  "fullName": "Test Student",
  "email": "test@example.com",
  "phone": "9876543210",
  "city": "Mumbai",
  "username": "test_student",
  "password": "test123"
}
```

Success response:

```json
{
  "message": "Registered test_student"
}
```

Status:

```text
201 Created
```

The full name and valid email are required. Username and password are also required.

## Login

Method:

```text
POST
```

URL:

```text
http://localhost:3000/login
```

Body:

```json
{
  "username": "test_student",
  "password": "test123"
}
```

Success response:

```json
{
  "message": "Welcome test_student"
}
```

Status:

```text
200 OK
```

## Get a user profile

Method:

```text
GET
```

URL:

```text
http://localhost:3000/users/test_student
```

Response:

```json
{
  "username": "test_student",
  "fullName": "Test Student",
  "email": "test@example.com",
  "phone": "9876543210",
  "city": "Mumbai",
  "joined": "Wed Dec 30 2026"
}
```

The password is never returned.

## Update a profile with PATCH

PATCH keeps profile fields that you omit.

Method:

```text
PATCH
```

URL:

```text
http://localhost:3000/users/test_student
```

Body:

```json
{
  "city": "Pune",
  "password": "test123"
}
```

The password is required as confirmation.

Success response:

```json
{
  "message": "Profile updated"
}
```

## Replace a profile with PUT

PUT replaces the profile fields. Send all profile fields.

Method:

```text
PUT
```

URL:

```text
http://localhost:3000/users/test_student
```

Body:

```json
{
  "fullName": "Test Student Updated",
  "email": "updated@example.com",
  "phone": "9999999999",
  "city": "Delhi",
  "password": "test123"
}
```

Success response:

```json
{
  "message": "Profile updated"
}
```

## Student CRUD API

### Get all students

```text
GET http://localhost:3000/students
```

Initial response:

```json
[
  {
    "id": 1,
    "name": "Ravi",
    "course": "Python"
  }
]
```

### Add a student

```text
POST http://localhost:3000/students
```

Body:

```json
{
  "name": "Anita",
  "course": "Java"
}
```

Response:

```json
{
  "id": 2,
  "name": "Anita",
  "course": "Java"
}
```

Status:

```text
201 Created
```

### Replace a student with PUT

```text
PUT http://localhost:3000/students/2
```

Body:

```json
{
  "name": "Anita Singh",
  "course": "JavaScript"
}
```

### Update a student with PATCH

```text
PATCH http://localhost:3000/students/2
```

Body:

```json
{
  "course": "Python"
}
```

PATCH keeps fields that you omit.

### Delete a student

```text
DELETE http://localhost:3000/students/2
```

No body is required.

## Practice responses

### Redirect

```text
GET http://localhost:3000/old-students
```

Response:

```text
301 Moved Permanently
Location: /students
```

Postman normally follows the redirect.

### Server error

```text
GET http://localhost:3000/crash
```

Response:

```json
{
  "error": "Something broke on the server"
}
```

Status:

```text
500 Internal Server Error
```

### Maintenance

```text
GET http://localhost:3000/maintenance
```

Response:

```json
{
  "error": "Server is under maintenance"
}
```

Status:

```text
503 Service Unavailable
```

## Error responses

Examples:

```json
{
  "error": "Username already taken"
}
```

```json
{
  "error": "A valid email is required"
}
```

```json
{
  "error": "Wrong username or password"
}
```

```json
{
  "error": "User not found"
}
```

```json
{
  "error": "Invalid JSON"
}
```

## Data storage

Users and students are stored in memory in `server.js`.

- Restarting the server clears registered users.
- Added or modified students are cleared.
- The default Ravi student returns after restart.
- This project does not currently use a database or persistent JSON file.

For permanent storage, add a database such as SQLite, PostgreSQL, or MongoDB.
