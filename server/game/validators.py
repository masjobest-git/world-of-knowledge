from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core.exceptions import ValidationError

User = get_user_model()
MAX_PASSWORD_LENGTH = 4096


def validate_registration(data):
    errors = {}

    username = data.get("username", "")
    password = data.get("password", "")
    confirm_password = data.get("confirm_password", "")

    if not isinstance(username, str):
        username = ""

    username = username.strip()

    if not username:
        errors["username"] = "Username is required."
    elif len(username) > 150:
        errors["username"] = "Username is too long."
    else:
        try:
            UnicodeUsernameValidator()(username)
        except ValidationError:
            errors["username"] = "Username contains invalid characters."

        if "username" not in errors and User.objects.filter(username=username).exists():
            errors["username"] = "Username already exists."

    if not isinstance(password, str) or not password:
        errors["password"] = "Password is required."
    elif len(password) > MAX_PASSWORD_LENGTH:
        errors["password"] = "Password is too long."
    else:
        try:
            validate_password(password, User(username=username))
        except ValidationError as error:
            errors["password"] = error.messages

    if not isinstance(confirm_password, str) or password != confirm_password:
        errors["confirm_password"] = "Passwords do not match."

    return errors
