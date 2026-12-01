package com.zerothreat.service;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class TargetUrlTest {

    @ParameterizedTest
    @CsvSource({
            "http://host/page.php?id=1, http://host/page.php?id=1",
            "http://host:8899/vuln?id=1&x=a%20b, http://host:8899/vuln?id=1&x=a%20b",
            "https://host/a%2Fb#top, https://host/a%2Fb",
            "https://host, https://host",
            "host/page?id=1, http://host/page?id=1",
            "127.0.0.1, http://127.0.0.1",
    })
    void keepsTheQueryString(String target, String expected) {
        assertThat(ScanService.buildTargetUrl(target)).isEqualTo(expected);
    }
}
