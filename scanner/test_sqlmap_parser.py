"""Run with: python3 -m unittest test_sqlmap_parser"""

import unittest

from scanner import VulnerabilityScanner

SAFE = """\
[15:34:55] [WARNING] heuristic (basic) test shows that GET parameter 'id' might not be injectable
[15:34:56] [WARNING] GET parameter 'id' does not seem to be injectable
[15:34:56] [ERROR] all tested parameters do not appear to be injectable. Try to increase values
"""

VULNERABLE = """\
[15:34:53] [INFO] heuristic (basic) test shows that GET parameter 'id' might be injectable
GET parameter 'id' is vulnerable. Do you want to keep testing the others (if any)? [y/N] N
sqlmap identified the following injection point(s) with a total of 49 HTTP(s) requests:
---
Parameter: id (GET)
    Type: boolean-based blind
    Title: AND boolean-based blind - WHERE or HAVING clause
    Payload: id=1 AND 9373=9373

    Type: UNION query
    Title: Generic UNION query (NULL) - 1 column
    Payload: id=1 UNION ALL SELECT 1-- wEdk

Parameter: name (GET)
    Type: error-based
    Title: MySQL error-based
    Payload: name=x
---
[15:34:56] [INFO] the back-end DBMS is SQLite
"""


class SqlmapParserTest(unittest.TestCase):
    def setUp(self):
        self.scanner = VulnerabilityScanner("127.0.0.1")

    def test_safe_page_has_no_finding(self):
        self.assertEqual(self.scanner._parse_sqlmap_output(SAFE), [])

    def test_empty_output(self):
        self.assertEqual(self.scanner._parse_sqlmap_output(""), [])

    def test_one_finding_per_parameter(self):
        findings = self.scanner._parse_sqlmap_output(VULNERABLE)
        self.assertEqual([f["parameter"] for f in findings], ["id (GET)", "name (GET)"])
        self.assertEqual(findings[0]["vulnerability_type"], "boolean-based blind, UNION query")
        self.assertEqual(findings[0]["payload"], "id=1 AND 9373=9373")

    def test_url_keeps_its_parameters(self):
        scanner = VulnerabilityScanner("127.0.0.1", "http://127.0.0.1:8899/vuln?id=1&x=a%20b")
        self.assertEqual(scanner.target_url, "http://127.0.0.1:8899/vuln?id=1&x=a%20b")


if __name__ == "__main__":
    unittest.main()
