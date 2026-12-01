package com.zerothreat.service;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Turns what Nmap says about a service into something the NVD can search.
 * Returns nothing when the exact version is unknown: searching on the product
 * alone would list vulnerabilities of every version ever released.
 */
final class ServiceIdentity {

    private static final Pattern EXACT_VERSION = Pattern.compile("\\d[\\w.+-]*");

    // "vsftpd 2.3.4" matches, "PostgreSQL DB 9.6.0 or later" and "Node.js" do not
    private static final Pattern PRODUCT_AND_VERSION = Pattern.compile("(\\D.*?)\\s+(\\d+(?:\\.\\d+)+\\S*)");

    // Nmap and the NVD do not always use the same vendor name
    private static final Map<String, String> NVD_NAMES = Map.of(
            "mysql:mysql", "oracle:mysql",
            "igor_sysoev:nginx", "f5:nginx");

    private ServiceIdentity() {
    }

    /**
     * cpe:/a:apache:http_server:2.2.8 -> cpe:2.3:a:apache:http_server:2.2.8:*:*:*:*:*:*:*
     */
    static Optional<String> toCpeName(String nmapCpe) {
        if (nmapCpe == null || !nmapCpe.startsWith("cpe:/a:")) {
            return Optional.empty();
        }
        String[] parts = nmapCpe.substring("cpe:/a:".length()).split(":");
        if (parts.length < 3) {
            return Optional.empty();
        }
        String version;
        String name;
        try {
            name = decode(parts[0]) + ":" + decode(parts[1]);
            version = decode(parts[2]);
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
        if (!EXACT_VERSION.matcher(version).matches()) {
            return Optional.empty();
        }
        String[] nvdName = NVD_NAMES.getOrDefault(name, name).split(":");
        if (nvdName.length != 2) {
            return Optional.empty();
        }
        return Optional.of("cpe:2.3:a:" + escape(nvdName[0]) + ":" + escape(nvdName[1]) + ":" + escape(version)
                + ":*:*:*:*:*:*:*");
    }

    /**
     * Keyword search for services without a usable CPE, only with an exact version
     */
    static Optional<String> toKeyword(String productAndVersion) {
        if (productAndVersion == null) {
            return Optional.empty();
        }
        Matcher matcher = PRODUCT_AND_VERSION.matcher(productAndVersion.trim());
        return matcher.matches() ? Optional.of(matcher.group(1) + " " + matcher.group(2)) : Optional.empty();
    }

    private static String decode(String part) {
        return URLDecoder.decode(part.replace("+", "%2B"), StandardCharsets.UTF_8);
    }

    private static String escape(String part) {
        return part.replaceAll("([^A-Za-z0-9._-])", "\\\\$1");
    }
}
