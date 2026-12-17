export type PasswordChecks = {
    hasLength: boolean;
    hasLowercase: boolean;
    hasUppercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
};

export default function PasswordValidation(password: string): PasswordChecks {
    return {
        hasLength: password.length >= 8,
        hasLowercase: /[a-z]/.test(password),
        hasUppercase: /[A-Z]/.test(password),
        hasNumber: /[0-9]/.test(password),
        hasSpecial: /[!@#$%^&*()_+\-=[\]{};:',.<>?/]/.test(password),
    };
}