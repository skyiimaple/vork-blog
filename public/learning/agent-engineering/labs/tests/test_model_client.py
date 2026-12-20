import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import model_client


class ModelClientTests(unittest.TestCase):
    def test_multiple_calls_keep_assistant_and_corresponding_tool_ids(self):
        requests = []

        def provider(payload):
            requests.append(copy.deepcopy(payload))
            if len(requests) == 1:
                return {"role": "assistant", "content": None, "tool_calls": [
                    {"id": "a", "type": "function", "function": {"name": "stock_lookup", "arguments": '{"sku":"book"}'}},
                    {"id": "b", "type": "function", "function": {"name": "stock_lookup", "arguments": '{"sku":"pen"}'}},
                ]}
            return {"role": "assistant", "content": "book=7, pen=12"}

        result = model_client.run_agent("check stock", provider)
        self.assertEqual(result["answer"], "book=7, pen=12")
        self.assertEqual([m["role"] for m in requests[1]["messages"]], ["system", "user", "assistant", "tool", "tool"])
        self.assertEqual([m["tool_call_id"] for m in requests[1]["messages"] if m["role"] == "tool"], ["a", "b"])

    def test_unknown_tools_extra_arguments_and_endless_calls_are_rejected(self):
        with self.assertRaises(ValueError):
            model_client.dispatch("delete_all", {})
        with self.assertRaises(ValueError):
            model_client.dispatch("stock_lookup", {"sku": "book", "tenant": "other"})
        def endless(_payload):
            return {"role": "assistant", "content": None, "tool_calls": [
                {"id": "a", "type": "function", "function": {"name": "stock_lookup", "arguments": '{"sku":"book"}'}}
            ]}
        with self.assertRaises(RuntimeError):
            model_client.run_agent("stock", endless, max_turns=2)


if __name__ == '__main__':
    unittest.main()
