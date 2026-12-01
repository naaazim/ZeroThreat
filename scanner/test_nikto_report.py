"""Run with: python3 -m unittest test_nikto_report"""

import unittest

from scanner import VulnerabilityScanner

REPORT = '''"Nikto - v2.5.0/"
"127.0.0.1","127.0.0.1","8898","","","","Apache/2.2.8 (Ubuntu) DAV/2"
"127.0.0.1","127.0.0.1","8898","https://example.org/x-frame-options","GET","/","The X-Frame-Options header is not present."
"127.0.0.1","127.0.0.1","8898","","HEAD","/","Apache/2.2.8 appears to be outdated, upgrade it."
"127.0.0.1","127.0.0.1","8898","CWE-552","GET","/phpinfo.php","PHP is installed, and a test script was found."
'''


class NiktoReportTest(unittest.TestCase):
    def setUp(self):
        self.scanner = VulnerabilityScanner("127.0.0.1")

    def test_reads_findings_and_skips_headers(self):
        findings = self.scanner._parse_nikto_report(REPORT)
        self.assertEqual(
            [(f["method"], f["uri"], f["osvdb_id"]) for f in findings],
            [("GET", "/", ""), ("HEAD", "/", ""), ("GET", "/phpinfo.php", "CWE-552")]
        )

    def test_message_keeps_commas_and_link(self):
        findings = self.scanner._parse_nikto_report(REPORT)
        self.assertEqual(findings[2]["description"], "PHP is installed, and a test script was found.")
        self.assertIn("(https://example.org/x-frame-options)", findings[0]["description"])

    def test_empty_or_truncated_report(self):
        self.assertEqual(self.scanner._parse_nikto_report(""), [])
        self.assertEqual(self.scanner._parse_nikto_report('"127.0.0.1","127.0'), [])

    def test_values_fit_the_database(self):
        row = '"h","i","80","%s","%s","/%s","m"' % ("R" * 80, "M" * 20, "u" * 600)
        finding = self.scanner._parse_nikto_report(row)[0]
        self.assertEqual([len(finding[k]) for k in ("osvdb_id", "method", "uri")], [50, 10, 500])

    def test_target_is_a_directory(self):
        for url, expected in (
            ("http://h", "http://h"),
            ("http://h/", "http://h/"),
            ("http://h/app", "http://h/app"),
            ("http://h/app/", "http://h/app/"),
            ("http://h/app/page.php", "http://h/app/"),
            ("http://h/page.php?id=1", "http://h/"),
            ("http://h/vuln?id=1", "http://h/"),
            ("http://h/app/?id=1", "http://h/app/"),
            ("http://h:81/?id=1", "http://h:81/"),
        ):
            self.assertEqual(VulnerabilityScanner._nikto_target(url), expected, url)


if __name__ == "__main__":
    unittest.main()
