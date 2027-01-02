export const STATUSES = ['todo', 'doing', 'done'];

export const MAX_PROJECTS_PER_USER = 100;
export const MAX_TASKS_PER_USER = 500;

export const escapeRegex = text => {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const COMMON_PASSWORDS = new Set([
    'password', 'password1', 'password123', '1234567890', '12345678910',
    'qwertyuiop', 'qwerty12345', 'iloveyou123', 'letmein1234', 'welcome1234',
    'admin12345', 'abcdefghij', 'changeme123', 'todo123', 
]);

export const passwordProblem = (password, { name = '', email = '' } = {}) => {
    if (typeof password !== 'string') {
        return 'Password is required.';
    }
    if (password.length < 10) {
        return 'Password must be at least 10 characters long';
    }
    if (Buffer.byteLength(password, 'utf-8') > 72) {
        return 'Password must not be longer than 72 bytes.';
    }
    
    const lower = password.toLowerCase();
    if (COMMON_PASSWORDS.has(lower)) {
        return 'That password is too common. Choose another.';
    }

    const emailName = email.split('@')[0].toLowerCase();
    if (emailName.length >= 4 && lower.includes(emailName)) {
        return 'Your password must not contain your email name.';
    }
    if (name.length >= 4 && lower.includes(name.toLowerCase())) {
        return 'Your password must not contain your name.';
    }

    return '';
}