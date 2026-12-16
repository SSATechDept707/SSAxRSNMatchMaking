

export default function PasswordValidation(password: string): string | null {

    if (password.length < 8) {
        return "Password must be at least 8 characters long";
    }

    let hasUppercase = false;
    let hasLowercase = false;
    let hasNumber = false;
    let hasSpecial = false;
for (let i = 0; i < password.length; i++) {
   
    let char = password[i];

    if (char >= "A" && char <= "Z") {
        hasUppercase = true;
    }
    
    if (char >= "a" && char <= "z") {
        hasLowercase = true;
    }
    
    if (char >= "0" && char <= "9") {
        hasNumber = true;
    }
    
    if ("!@#$%^&*()_+-=[]{};:',.<>?/".includes(char)) {
        hasSpecial = true;
    }
}

return {
    hasLength: password.length >= 8,
    hasLowercase,
    hasUppercase,
    hasNumber,
    hasSpecial
};
}
