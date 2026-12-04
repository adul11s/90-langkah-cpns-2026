import http.client
import json
import subprocess
import os
import sys
import time
import unittest


class ServerSmokeTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.process = subprocess.Popen(
            [sys.executable, "-u", "server.py"],
            env={**os.environ, "CPNS_HOST": "127.0.0.1", "CPNS_PORT": "0"},
            stdout=subprocess.PIPE, text=True,
        )
        cls.port = int(cls.process.stdout.readline().strip().rsplit(":", 1)[-1])

    @classmethod
    def tearDownClass(cls):
        cls.process.terminate()
        cls.process.wait(timeout=5)
        cls.process.stdout.close()

    def test_root_serves_learning_center(self):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=2)
        connection.request("GET", "/")
        response = connection.getresponse()
        body = response.read().decode("utf-8")
        connection.close()

        self.assertEqual(response.status, 200)
        self.assertIn("CPNS Learning Center", body)
        self.assertIn("Navigasi utama", body)

    def test_unknown_path_returns_not_found(self):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=2)
        connection.request("GET", "/tidak-ada")
        response = connection.getresponse()
        response.read()
        connection.close()

        self.assertEqual(response.status, 404)

    def test_status_endpoint_reports_actual_p1_state(self):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=2)
        connection.request("GET", "/api/status")
        response = connection.getresponse()
        body = json.loads(response.read().decode("utf-8"))
        connection.close()

        self.assertEqual(response.status, 200)
        self.assertEqual(body["project"], "CPNS Learning Center")
        self.assertEqual(body["phase"], "P1 berjalan")
        self.assertTrue(body["features"]["lessons"])

    def test_profile_endpoint_returns_local_configuration(self):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=2)
        connection.request("GET", "/api/profile")
        response = connection.getresponse()
        body = json.loads(response.read().decode("utf-8"))
        connection.close()

        self.assertEqual(response.status, 200)
        self.assertEqual(body["targetPosition"], "Penelaah Teknis Kebijakan")
        self.assertEqual(body["timezone"], "Asia/Jakarta")


if __name__ == "__main__":
    unittest.main()
