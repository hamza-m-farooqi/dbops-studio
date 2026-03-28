from cryptography.fernet import Fernet
import os

# Should be kept safe in an env var
ENCRYPTION_KEY = os.getenv("ENCRYPTION_KEY", Fernet.generate_key().decode("utf-8"))
cipher_suite = Fernet(ENCRYPTION_KEY.encode("utf-8"))

def encrypt_password(password: str) -> str:
    return cipher_suite.encrypt(password.encode("utf-8")).decode("utf-8")

def decrypt_password(encrypted_password: str) -> str:
    return cipher_suite.decrypt(encrypted_password.encode("utf-8")).decode("utf-8")
