"""Run only a hard-coded Python fixture in Docker; never fall back to host execution."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import uuid


def docker_command(name, image, docker="docker"):
    return [docker, "run", "--rm", "--name", name, "--pull", "never", "--network", "none",
            "--user", "65534:65534", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
            "--memory", "64m", "--memory-swap", "64m", "--cpus", "0.5", "--pids-limit", "32",
            "--tmpfs", "/tmp:rw,noexec,nosuid,size=16m", "-i", image, "python", "-I", "-B", "-"]


def execute(source, image="python:3.11-slim", docker="docker", timeout=8):
    if shutil.which(docker) is None:
        raise RuntimeError("Docker unavailable; refusing host fallback")
    info = subprocess.run([docker, "info"], capture_output=True, text=True, timeout=5)
    if info.returncode:
        raise RuntimeError("Docker daemon unavailable; refusing host fallback")
    name = "agent-lab-" + uuid.uuid4().hex[:12]
    try:
        completed = subprocess.run(docker_command(name, image, docker), input=source,
                                   capture_output=True, text=True, timeout=timeout)
        if completed.returncode:
            raise RuntimeError("container failed: " + completed.stderr[:500])
        return {"exit_code": completed.returncode, "stdout": completed.stdout[:4096], "isolation": "docker-not-microVM"}
    except subprocess.TimeoutExpired as error:
        raise RuntimeError("container timed out and cleanup requested") from error
    finally:
        subprocess.run([docker, "rm", "-f", name], capture_output=True, timeout=5)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", required=True)
    parser.add_argument("--workdir", type=Path, required=True)
    parser.add_argument("--image", default="python:3.11-slim")
    parser.add_argument("--timeout-demo", action="store_true")
    args = parser.parse_args()
    args.workdir.mkdir(parents=True, exist_ok=True)
    source = "while True: pass" if args.timeout_demo else 'import os,json; print(json.dumps({"uid":os.getuid(),"result":sum([1,2,3])}))'
    try:
        result = execute(source, args.image)
        (args.workdir / "sandbox-result.json").write_text(json.dumps(result, indent=2))
        print(json.dumps(result))
    except (RuntimeError, subprocess.TimeoutExpired) as error:
        parser.exit(2, f"STOP: {error}\n")
