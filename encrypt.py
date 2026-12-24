#!/usr/bin/env python3
"""Encrypt quotes.yaml into quotes.enc.json for the website.

Usage: python3 encrypt.py
Asks for the password, then writes quotes.enc.json next to this script.
quotes.yaml stays local (it is in .gitignore); only quotes.enc.json is published.
"""
import base64
import getpass
import json
import os
import sys
from pathlib import Path

import yaml
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITERATIONS = 600_000
HERE = Path(__file__).resolve().parent
SOURCE = HERE / "quotes.yaml"
TARGET = HERE / "quotes.enc.json"


def b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def main() -> int:
    plaintext = SOURCE.read_bytes()
    quotes = yaml.safe_load(plaintext)
    if not isinstance(quotes, list) or not quotes:
        print("quotes.yaml must contain a non-empty list of quotes", file=sys.stderr)
        return 1

    password = getpass.getpass("Heslo: ")
    if not password:
        print("Empty password, aborting.", file=sys.stderr)
        return 1
    if getpass.getpass("Heslo znovu: ") != password:
        print("Passwords do not match, aborting.", file=sys.stderr)
        return 1

    salt = os.urandom(16)
    iv = os.urandom(12)
    key = PBKDF2HMAC(
        algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITERATIONS
    ).derive(password.encode("utf-8"))
    ciphertext = AESGCM(key).encrypt(iv, plaintext, None)

    TARGET.write_text(
        json.dumps(
            {
                "iterations": ITERATIONS,
                "salt": b64(salt),
                "iv": b64(iv),
                "data": b64(ciphertext),
            },
            indent=2,
        )
        + "\n"
    )
    print(f"Wrote {TARGET.name} with {len(quotes)} quotes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
