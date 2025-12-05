# Authentication UI Implementation

This directory contains all authentication-related pages for the eCommerce SaaS platform.

## Pages

### Login Page (`/login`)
- Email and password authentication
- Form validation with Zod
- Error handling and display
- Link to registration and password reset
- Redirects to dashboard on successful login

### Register Page (`/register`)
- User registration with email and password
- Optional store name field
- Password confirmation validation
- Strong password requirements (min 8 chars, uppercase, lowercase, number)
- Automatic login after successful registration

### Forgot Password Page (`/forgot-password`)
- Email input for password reset request
- Sends reset instructions to user's email
- Success message confirmation
- Link back to login page

### Reset Password Page (`/reset-password`)
- Token-based password reset
- New password and confirmation fields
- Same password strength requirements as registration
- Redirects to login on success

## Form Validation

All forms use Zod schemas defined in `frontend/lib/validations.ts`:

- **loginSchema**: Email and password validation
- **registerSchema**: Registration with password confirmation and store name
- **forgotPasswordSchema**: Email validation
- **resetPasswordSchema**: Password reset with confirmation

## Authentication Flow

1. User submits credentials
2. Form validates input using Zod
3. API call made via `useAuth` hook
4. On success: tokens stored in Zustand store (persisted to localStorage)
5. User redirected to appropriate page
6. On error: error message displayed to user

## Integration with Auth System

These pages integrate with:
- **useAuth hook** (`frontend/hooks/useAuth.ts`): Provides authentication methods
- **authStore** (`frontend/stores/authStore.ts`): Manages authentication state
- **API client** (`frontend/lib/api.ts`): Handles API requests with token management

## Styling

All pages use:
- Tailwind CSS for styling
- ShadCN UI components (Card, Button, Input, Label)
- Consistent layout and spacing
- Responsive design for mobile and desktop

## Requirements Validation

This implementation satisfies:
- **Requirement 1.1**: User registration and login with JWT tokens
- **Requirement 1.3**: Password reset functionality with email verification
