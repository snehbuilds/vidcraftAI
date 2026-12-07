"""
Headless Antigravity (`agy`) Runner & Account Profile Manager
===========================================================
Runs `agy -p ... --output-format json` headlessly and manages isolated
account profile directories so users can switch between multiple accounts.
"""

import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional

CACHE_DIR = Path(os.environ.get("VIDEOAI_CACHE_DIR", str(Path.home() / ".cache" / "videoai")))
PROFILES_DIR = CACHE_DIR / "agy-profiles"
STATE_FILE = CACHE_DIR / "agy-accounts.json"


def find_agy_bin() -> Optional[str]:
    candidates = [
        os.environ.get("AGY_BIN", ""),
        str(Path.home() / ".local" / "bin" / "agy"),
        "/opt/homebrew/bin/agy",
        "/usr/local/bin/agy",
        shutil.which("agy") or "",
    ]
    for c in candidates:
        if c and os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    return None


def _load_state() -> Dict[str, Any]:
    PROFILES_DIR.mkdir(parents=True, exist_ok=True)
    if STATE_FILE.exists():
        try:
            data = json.loads(STATE_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                data.setdefault("active_account", "default")
                data.setdefault("accounts", ["default"])
                if "default" not in data["accounts"]:
                    data["accounts"].insert(0, "default")
                return data
        except Exception:
            pass
    return {"active_account": "default", "accounts": ["default"]}


def _save_state(state: Dict[str, Any]) -> None:
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(state, indent=2), encoding="utf-8")


def _safe_name(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "_", (name or "").strip()).strip("_")
    return cleaned or "account"


def get_profile_home(account: Optional[str] = None) -> Path:
    state = _load_state()
    acct = (account or state.get("active_account") or "default").strip()
    if acct == "default":
        return Path.home()
    p = PROFILES_DIR / _safe_name(acct)
    p.mkdir(parents=True, exist_ok=True)
    return p


def list_accounts() -> Dict[str, Any]:
    state = _load_state()
    agy_bin = find_agy_bin()
    version = None
    if agy_bin:
        try:
            r = subprocess.run([agy_bin, "--version"], capture_output=True, text=True, timeout=5)
            if r.returncode == 0:
                version = r.stdout.strip()
        except Exception:
            pass

    items: List[Dict[str, Any]] = []
    for acct in state["accounts"]:
        home = Path.home() if acct == "default" else (PROFILES_DIR / _safe_name(acct))
        cli_dir = home / ".gemini" / "antigravity-cli"
        items.append({
            "name": acct,
            "is_default": acct == "default",
            "home_dir": str(home),
            "initialized": cli_dir.exists(),
        })

    return {
        "status": "success",
        "agy_available": bool(agy_bin),
        "agy_bin": agy_bin,
        "agy_version": version,
        "active_account": state["active_account"],
        "accounts": items,
    }


def manage_account(action: str, name: str = "default") -> Dict[str, Any]:
    state = _load_state()
    act = (action or "").lower().strip()
    acct = "default" if name.strip() == "default" else _safe_name(name)

    if act == "add":
        if acct not in state["accounts"]:
            state["accounts"].append(acct)
        (PROFILES_DIR / acct).mkdir(parents=True, exist_ok=True)
        state["active_account"] = acct
        _save_state(state)
    elif act == "switch":
        if acct not in state["accounts"]:
            state["accounts"].append(acct)
        if acct != "default":
            (PROFILES_DIR / acct).mkdir(parents=True, exist_ok=True)
        state["active_account"] = acct
        _save_state(state)
    elif act == "delete":
        if acct == "default":
            raise ValueError("Cannot delete the default account profile")
        state["accounts"] = [a for a in state["accounts"] if a != acct]
        if state["active_account"] == acct:
            state["active_account"] = "default"
        shutil.rmtree(PROFILES_DIR / acct, ignore_errors=True)
        _save_state(state)
    elif act == "login":
        agy_bin = find_agy_bin()
        if not agy_bin:
            raise RuntimeError("agy CLI not found on this machine")
        home = get_profile_home(acct)
        if acct not in state["accounts"]:
            state["accounts"].append(acct)
        state["active_account"] = acct
        _save_state(state)
        # Launch Terminal.app so user can sign in / switch Google account interactively
        cmd_str = f'HOME="{home}" "{agy_bin}"'
        subprocess.Popen([
            "osascript", "-e",
            f'tell application "Terminal" to activate',
            "-e",
            f'tell application "Terminal" to do script "{cmd_str.replace(chr(34), chr(92) + chr(34))}"',
        ])
    else:
        raise ValueError(f"Unsupported action: {action}")

    return list_accounts()


def run_agy_headless(
    prompt: str,
    account: Optional[str] = None,
    model: Optional[str] = None,
    cwd: Optional[str] = None,
    timeout_sec: int = 90,
    auto_approve: bool = False,
    data_only: bool = False,
) -> Dict[str, Any]:
    agy_bin = find_agy_bin()
    if not agy_bin:
        raise RuntimeError("agy CLI not found. Install Antigravity CLI first.")

    state = _load_state()
    active = account or state.get("active_account") or "default"
    profile_home = get_profile_home(active)

    env = dict(os.environ)
    if data_only:
        inherited = {"PATH", "TMPDIR", "LANG", "LC_ALL", "USER", "LOGNAME", "SHELL", "SSL_CERT_FILE", "SSL_CERT_DIR"}
        env = {key: value for key, value in env.items() if key in inherited}
    env["HOME"] = str(profile_home)

    cmd = [agy_bin, "-p", prompt, "--output-format", "json", "--disable-slash-commands"]
    if data_only:
        cmd.extend(["--sandbox", "--print-timeout", f"{max(1, timeout_sec - 5)}s"])
    elif auto_approve:
        cmd.extend(["--dangerously-skip-permissions", "--mode", "accept-edits"])
    if model and model.strip():
        cmd.extend(["--model", model.strip()])

    proc = subprocess.run(
        cmd,
        cwd=cwd or str(Path(__file__).resolve().parents[3]),
        env=env,
        capture_output=True,
        text=True,
        timeout=timeout_sec,
    )

    if proc.returncode != 0:
        err_msg = (proc.stderr or proc.stdout or f"Exit code {proc.returncode}").strip()
        raise RuntimeError(f"agy failed ({active}): {err_msg[:400]}")

    raw_out = (proc.stdout or "").strip()
    parsed: Any = raw_out
    try:
        parsed = json.loads(raw_out)
    except Exception:
        pass

    text_resp = raw_out
    if isinstance(parsed, dict):
        if str(parsed.get("status", "")).upper() in {"ERROR", "FAILED", "FAILURE", "CANCELLED", "TIMEOUT"}:
            detail = parsed.get("error") or parsed.get("message") or "The model request did not complete."
            raise RuntimeError(str(detail)[:400])
        text_resp = parsed.get("response") or parsed.get("result") or parsed.get("text") or raw_out

    return {
        "status": "success",
        "account": active,
        "home_dir": str(profile_home),
        "response": text_resp,
        "raw": parsed,
    }
