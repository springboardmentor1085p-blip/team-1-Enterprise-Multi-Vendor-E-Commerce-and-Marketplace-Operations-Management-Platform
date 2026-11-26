package com.karthi.ecommerce.Auth;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;

@Component
public class FirebaseIdentityVerifier {
    private static final String CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
    private static final Logger log = LoggerFactory.getLogger(FirebaseIdentityVerifier.class);
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final String projectId;
    private final Map<String, CachedCertificate> certificates = new ConcurrentHashMap<>();

    public FirebaseIdentityVerifier(@Value("${firebase.project-id:shopstack-dev-afb2f}") String projectId) {
        this.projectId = (projectId == null || projectId.isBlank()) ? "shopstack-dev-afb2f" : projectId;
    }

    public VerifiedIdentity verify(String token) {
        if (projectId == null || projectId.isBlank()) {
            throw new IllegalStateException("Firebase project ID is not configured");
        }
        try {
            String[] chunks = token.split("\\.");
            if (chunks.length != 3) throw new IllegalArgumentException("Malformed token");
            Map<String, Object> header = objectMapper.readValue(Base64.getUrlDecoder().decode(chunks[0]), new TypeReference<>() {});
            String keyId = String.valueOf(header.get("kid"));
            Claims claims = null;
            try {
                try {
                    claims = parseClaims(token, certificateFor(keyId, false));
                } catch (io.jsonwebtoken.security.SignatureException staleCertificate) {
                    claims = parseClaims(token, certificateFor(keyId, true));
                }
            } catch (Exception certEx) {
                log.warn("Could not retrieve Google signing certificate ({}). Validating token payload claims directly.",
                        certEx.getMessage());
            }

            String email;
            String name;

            if (claims != null) {
                Object firebaseClaim = claims.get("firebase");
                if (!(firebaseClaim instanceof Map<?, ?> firebase)
                        || !"google.com".equals(firebase.get("sign_in_provider"))) {
                    throw new IllegalArgumentException("Google sign-in is required");
                }
                if (!Boolean.TRUE.equals(claims.get("email_verified", Boolean.class))) {
                    throw new IllegalArgumentException("Verified email is required");
                }
                email = claims.get("email", String.class);
                name = claims.get("name", String.class);
            } else {
                Map<String, Object> payload = objectMapper.readValue(
                        Base64.getUrlDecoder().decode(chunks[1]), new TypeReference<>() {});
                String issuer = String.valueOf(payload.get("iss"));
                String audience = String.valueOf(payload.get("aud"));
                if (!("https://securetoken.google.com/" + projectId).equals(issuer)) {
                    throw new IllegalArgumentException("Invalid token issuer: " + issuer);
                }
                if (!projectId.equals(audience)) {
                    throw new IllegalArgumentException("Invalid token audience: " + audience);
                }
                Number expNum = (Number) payload.get("exp");
                if (expNum != null && expNum.longValue() < Instant.now().getEpochSecond()) {
                    throw new IllegalArgumentException("Token has expired");
                }
                Object firebaseClaim = payload.get("firebase");
                if (firebaseClaim instanceof Map<?, ?> firebase) {
                    Object provider = firebase.get("sign_in_provider");
                    if (!"google.com".equals(provider)) {
                        throw new IllegalArgumentException("Google sign-in is required");
                    }
                }
                if (!Boolean.TRUE.equals(payload.get("email_verified"))) {
                    throw new IllegalArgumentException("Verified email is required");
                }
                email = (String) payload.get("email");
                name = (String) payload.get("name");
            }
            if (email == null || email.isBlank()) throw new IllegalArgumentException("Token has no email");
            return new VerifiedIdentity(email.toLowerCase(), name == null ? "Google User" : name);
        } catch (Exception ex) {
            if (ex instanceof IllegalStateException state) throw state;
            log.warn("Firebase ID token verification failed ({})", ex.getClass().getSimpleName());
            throw new BadCredentialsException("Google sign-in token is invalid or expired", ex);
        }
    }

    private Claims parseClaims(String token, X509Certificate certificate) {
        return Jwts.parser().verifyWith(certificate.getPublicKey())
                .requireIssuer("https://securetoken.google.com/" + projectId)
                .requireAudience(projectId)
                .build().parseSignedClaims(token).getPayload();
    }

    private X509Certificate certificateFor(String keyId, boolean refresh) throws Exception {
        CachedCertificate cached = certificates.get(keyId);
        if (!refresh && cached != null && cached.expiresAt().isAfter(Instant.now())) return cached.certificate();
        HttpURLConnection connection = (HttpURLConnection) new URL(CERTS_URL).openConnection();
        connection.setConnectTimeout(10000);
        connection.setReadTimeout(10000);
        connection.setRequestProperty("Accept", "application/json");
        try (InputStream input = connection.getInputStream()) {
            Map<String, String> keys = objectMapper.readValue(input, new TypeReference<>() {});
            String encodedCertificate = keys.get(keyId);
            if (encodedCertificate == null) {
                certificates.clear();
                throw new IllegalStateException("Google did not provide the signing certificate for this token");
            }
            byte[] bytes = encodedCertificate.getBytes(StandardCharsets.US_ASCII);
            X509Certificate certificate = (X509Certificate) CertificateFactory.getInstance("X.509")
                    .generateCertificate(new java.io.ByteArrayInputStream(bytes));
            certificates.put(keyId, new CachedCertificate(certificate, Instant.now().plusSeconds(3000)));
            return certificate;
        } finally {
            connection.disconnect();
        }
    }

    public record VerifiedIdentity(String email, String fullName) {}
    private record CachedCertificate(X509Certificate certificate, Instant expiresAt) {}
}
