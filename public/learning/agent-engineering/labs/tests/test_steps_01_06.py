"""Behavior tests; run from labs with python -m unittest discover -s tests."""
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


def load(n):
    assert (ROOT / f"step{n:02}.py").exists(), f"missing runnable step{n:02}"
    spec = importlib.util.spec_from_file_location(f"step{n:02}", ROOT / f"step{n:02}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class LabBehavior(unittest.TestCase):
    def run_lab(self, n, workdir, *args):
        return subprocess.run([sys.executable, str(ROOT / f"step{n:02}.py"), "--demo",
                               "--workdir", str(workdir), *args], capture_output=True, text=True)

    # Removing resume support must lose progress or repeat completed work.
    def test_checkpoint_resumes_after_injected_crash(self):
        with tempfile.TemporaryDirectory() as folder:
            first = self.run_lab(1, folder, "--crash-after", "observe")
            self.assertEqual(first.returncode, 2, first.stderr)
            self.assertTrue((Path(folder) / "checkpoint.json").exists(), "crash must preserve checkpoint")
            state = json.loads((Path(folder) / "checkpoint.json").read_text())
            self.assertEqual(state["next"], "decide")
            result = self.run_lab(1, folder)
            self.assertEqual(result.returncode, 0, result.stderr)
            final = json.loads((Path(folder) / "checkpoint.json").read_text())
            self.assertEqual(final["history"], ["observe", "decide", "act", "verify"])

    # A mutation that concatenates SQL or ignores argument bounds is caught here.
    def test_database_query_is_bounded_and_parameterized(self):
        m = load(2)
        with tempfile.TemporaryDirectory() as folder:
            db = m.prepare_db(Path(folder))
            self.assertEqual(m.lookup(db, "键盘", 1)[0]["sku"], "P001")
            self.assertEqual(m.lookup(db, "' OR 1=1 --", 5), [])
            with self.assertRaises(ValueError):
                m.lookup(db, "", 999)

    # Import-time browser startup would break stdlib-only inspection.
    def test_browser_fixture_requires_login(self):
        m = load(3)
        import urllib.request
        import urllib.error
        with m.demo_site() as url:
            with self.assertRaises(urllib.error.HTTPError) as error:
                urllib.request.urlopen(url + "/products")
            self.assertEqual(error.exception.code, 401)

    # Removing tenant filtering would reveal the other user's secret.
    def test_memory_tenant_isolation_and_context_budget(self):
        m = load(4)
        records = [{"tenant": "a", "id": "1", "text": "Python deadline Monday"},
                   {"tenant": "b", "id": "2", "text": "Python SECRET"}]
        result = m.context(records, "a", "Python", budget=80)
        self.assertNotIn("SECRET", json.dumps(result))
        self.assertLessEqual(len(result["text"]), 80)
        self.assertEqual(result["sources"], ["1"])

    # Passing a bad implementation through review must fail acceptance.
    def test_reviewer_rejects_wrong_result(self):
        m = load(5)
        self.assertFalse(m.review({"role": "coder", "values": [3, 1, 3], "result": [1, 3, 3]})["accepted"])
        with tempfile.TemporaryDirectory() as folder:
            result = self.run_lab(5, folder)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertTrue(json.loads((Path(folder) / "handoff.json").read_text())["review"]["accepted"])

    # Host fallback would produce a success even with a missing Docker binary.
    def test_sandbox_missing_engine_fails_closed(self):
        m = load(6)
        with self.assertRaises(RuntimeError):
            m.execute("print(1)", docker="/definitely/missing/docker")

    def test_sandbox_has_no_host_mount_or_network(self):
        command = load(6).docker_command("lab-test", "python:3.11-slim")
        self.assertEqual(command[command.index("--network") + 1], "none")
        self.assertNotIn("-v", command)
        self.assertNotIn("--mount", command)
        self.assertEqual(command[command.index("--user") + 1], "65534:65534")


if __name__ == "__main__":
    unittest.main()
