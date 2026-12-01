package com.zerothreat.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class ServiceIdentityTest {

    @ParameterizedTest
    @CsvSource({
            "cpe:/a:apache:http_server:2.2.8, cpe:2.3:a:apache:http_server:2.2.8:*:*:*:*:*:*:*",
            "cpe:/a:openbsd:openssh:4.7p1, cpe:2.3:a:openbsd:openssh:4.7p1:*:*:*:*:*:*:*",
            "cpe:/a:mysql:mysql:5.0.51a, cpe:2.3:a:oracle:mysql:5.0.51a:*:*:*:*:*:*:*",
            "cpe:/a:igor_sysoev:nginx:1.18.0, cpe:2.3:a:f5:nginx:1.18.0:*:*:*:*:*:*:*",
    })
    void convertsNmapCpe(String nmapCpe, String expected) {
        assertThat(ServiceIdentity.toCpeName(nmapCpe)).contains(expected);
    }

    @Test
    void escapesSpecialCharacters() {
        assertThat(ServiceIdentity.toCpeName("cpe:/a:vendor:c%2b%2b:1.0"))
                .contains("cpe:2.3:a:vendor:c\\+\\+:1.0:*:*:*:*:*:*:*");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = { "", "cpe:/a:apache:tomcat", "cpe:/a:a:b:-", "cpe:/a:a:b:*", "cpe:/o:linux:linux_kernel:5.4",
            "cpe:/a:a:b:%zz", "cpe:/a:::1.0", "cpe:/a:x%3ay:b:1.0" })
    void ignoresCpeWithoutExactVersion(String nmapCpe) {
        assertThat(ServiceIdentity.toCpeName(nmapCpe)).isEmpty();
    }

    @Test
    void buildsKeywordFromExactVersion() {
        assertThat(ServiceIdentity.toKeyword("vsftpd 2.3.4")).contains("vsftpd 2.3.4");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = { "", "http", "Node.js", "Apache Tomcat", "PostgreSQL DB 9.6.0 or later", "Samba smbd 3.X - 4.X" })
    void ignoresServiceWithoutExactVersion(String productAndVersion) {
        assertThat(ServiceIdentity.toKeyword(productAndVersion)).isEmpty();
    }
}
