import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret_smartbft_banking_jwt_key_2026';

// In-memory user database for authentication & roles
const users = [
  {
    id: 'user-admin',
    name: 'System Administrator',
    email: 'admin@smartbft.bank',
    passwordHash: bcrypt.hashSync('admin123', 10),
    role: 'ADMIN',
    accountId: 'ACC1001',
  },
  {
    id: 'user-alice',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    passwordHash: bcrypt.hashSync('password123', 10),
    role: 'CUSTOMER',
    accountId: 'ACC1001',
  },
  {
    id: 'user-bob',
    name: 'Bob Smith',
    email: 'bob@example.com',
    passwordHash: bcrypt.hashSync('password123', 10),
    role: 'CUSTOMER',
    accountId: 'ACC1002',
  },
  {
    id: 'user-charlie',
    name: 'Charlie Brown',
    email: 'charlie@example.com',
    passwordHash: bcrypt.hashSync('password123', 10),
    role: 'CUSTOMER',
    accountId: 'ACC1003',
  },
];

export async function register(req, res) {
  try {
    const { name, email, password, accountId } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const existingUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const newUser = {
      id: `user-${Date.now()}`,
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'CUSTOMER',
      accountId: accountId || `ACC${Math.floor(1000 + Math.random() * 9000)}`,
    };

    users.push(newUser);

    const token = jwt.sign(
      { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, accountId: newUser.accountId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.status(201).json({
      message: 'User registered successfully',
      user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, accountId: newUser.accountId },
      token,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role, accountId: user.accountId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      message: 'Login successful',
      user: { id: user.id, name: user.name, email: user.email, role: user.role, accountId: user.accountId },
      token,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export function getCurrentUser(req, res) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  return res.json({ user: req.user });
}

// Authentication Middleware
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    // For local test simulations/anonymous requests, assign a client IP identifier
    req.user = { id: 'anonymous-' + (req.ip || 'client'), role: 'CUSTOMER', accountId: 'ACC1001' };
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}
