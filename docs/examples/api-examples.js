/**
 * API USAGE EXAMPLES
 * ==================
 * 
 * Examples of how to interact with the authentication API
 */

// ============================================
// 1. REGISTER NEW USER
// ============================================

/**
 * POST /api/auth/register
 * Queue Integration: Sends welcome email (NORMAL) + verification email (HIGH)
 */

const registerExample = {
  endpoint: 'POST /api/auth/register',
  request: {
    body: {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'SecurePass123!',
    },
  },
  response: {
    success: true,
    data: {
      user: {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        isEmailVerified: false,
        role: 'user',
        isActive: true,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      },
      tokens: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        expiresIn: 900, // 15 minutes
      },
      message: 'Registration successful. Please check your email to verify your account.',
    },
  },
};

// ============================================
// 2. LOGIN USER
// ============================================

/**
 * POST /api/auth/login
 * Queue Integration: Sends login alert notification + email (optional)
 */

const loginExample = {
  endpoint: 'POST /api/auth/login',
  request: {
    body: {
      email: 'john@example.com',
      password: 'SecurePass123!',
    },
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)...',
    },
  },
  response: {
    success: true,
    data: {
      user: {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        isEmailVerified: true,
        role: 'user',
        lastLogin: '2024-01-01T12:00:00.000Z',
      },
      tokens: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        expiresIn: 900,
      },
      message: 'Login successful',
    },
  },
};

// ============================================
// 3. REFRESH TOKEN
// ============================================

/**
 * POST /api/auth/refresh
 * No queue integration
 */

const refreshTokenExample = {
  endpoint: 'POST /api/auth/refresh',
  request: {
    body: {
      refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    },
  },
  response: {
    success: true,
    data: {
      tokens: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        expiresIn: 900,
      },
      message: 'Token refreshed successfully',
    },
  },
};

// ============================================
// 4. LOGOUT
// ============================================

/**
 * POST /api/auth/logout
 * Requires authentication
 * No queue integration
 */

const logoutExample = {
  endpoint: 'POST /api/auth/logout',
  request: {
    headers: {
      Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    },
    body: {
      refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    },
  },
  response: {
    success: true,
    data: {
      message: 'Logout successful',
    },
  },
};

// ============================================
// 5. FORGOT PASSWORD
// ============================================

/**
 * POST /api/auth/forgot-password
 * Queue Integration: Sends password reset email (HIGH priority)
 */

const forgotPasswordExample = {
  endpoint: 'POST /api/auth/forgot-password',
  request: {
    body: {
      email: 'john@example.com',
    },
  },
  response: {
    success: true,
    data: {
      message: 'If your email is registered, you will receive a password reset link.',
    },
  },
};

// ============================================
// 6. RESET PASSWORD
// ============================================

/**
 * POST /api/auth/reset-password
 * Queue Integration: Sends confirmation email (NORMAL priority)
 */

const resetPasswordExample = {
  endpoint: 'POST /api/auth/reset-password',
  request: {
    body: {
      token: 'abc123def456...',
      password: 'NewSecurePass123!',
    },
  },
  response: {
    success: true,
    data: {
      message: 'Password reset successful. Please login with your new password.',
    },
  },
};

// ============================================
// 7. VERIFY EMAIL
// ============================================

/**
 * POST /api/auth/verify-email
 * No queue integration
 */

const verifyEmailExample = {
  endpoint: 'POST /api/auth/verify-email',
  request: {
    body: {
      token: 'xyz789abc123...',
    },
  },
  response: {
    success: true,
    data: {
      message: 'Email verified successfully',
    },
  },
};

// ============================================
// 8. GET CURRENT USER
// ============================================

/**
 * GET /api/auth/me
 * Requires authentication
 * No queue integration
 */

const getCurrentUserExample = {
  endpoint: 'GET /api/auth/me',
  request: {
    headers: {
      Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    },
  },
  response: {
    success: true,
    data: {
      user: {
        _id: '507f1f77bcf86cd799439011',
        name: 'John Doe',
        email: 'john@example.com',
        isEmailVerified: true,
        role: 'user',
        lastLogin: '2024-01-01T12:00:00.000Z',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T12:00:00.000Z',
      },
    },
  },
};

// ============================================
// ERROR RESPONSES
// ============================================

const errorExamples = {
  validation: {
    status: 400,
    response: {
      success: false,
      message: 'Validation failed',
      errors: [
        {
          field: 'email',
          message: 'Please provide a valid email address',
        },
        {
          field: 'password',
          message: 'Password must contain uppercase, lowercase, number, and special character',
        },
      ],
    },
  },
  
  unauthorized: {
    status: 401,
    response: {
      success: false,
      message: 'Invalid access token',
    },
  },
  
  tokenExpired: {
    status: 401,
    response: {
      success: false,
      message: 'Access token expired',
      code: 'TOKEN_EXPIRED',
    },
  },
  
  rateLimitExceeded: {
    status: 429,
    response: {
      success: false,
      message: 'Too many login attempts, please try again later',
    },
  },
};

module.exports = {
  registerExample,
  loginExample,
  refreshTokenExample,
  logoutExample,
  forgotPasswordExample,
  resetPasswordExample,
  verifyEmailExample,
  getCurrentUserExample,
  errorExamples,
};
