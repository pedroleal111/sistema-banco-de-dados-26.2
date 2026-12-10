package br.uema.equipamentos.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class JwtService {

    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();

    private final byte[] secretBytes;
    private final long expirationMs;
    private final ObjectMapper objectMapper;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration:3600000}") long expirationMs,
            ObjectMapper objectMapper
    ) {
        this.secretBytes = deriveKeyBytes(secret);
        this.expirationMs = expirationMs;
        this.objectMapper = objectMapper;
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    public String generateToken(AuthenticatedUser user) {
        try {
            long nowSeconds = System.currentTimeMillis() / 1000L;
            long expSeconds = (System.currentTimeMillis() + expirationMs) / 1000L;

            Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sub", String.valueOf(user.idUsuario()));
            payload.put("email", user.email());
            payload.put("perfil", user.perfil());
            payload.put("iat", nowSeconds);
            payload.put("exp", expSeconds);

            String headerB64 = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(header));
            String payloadB64 = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = headerB64 + "." + payloadB64;
            String signatureB64 = sign(signingInput);
            return signingInput + "." + signatureB64;
        } catch (Exception e) {
            throw new IllegalStateException("Erro ao gerar token JWT.", e);
        }
    }

    public Optional<Integer> validateAndExtractUserId(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return Optional.empty();
            }
            String signingInput = parts[0] + "." + parts[1];
            String expectedSig = sign(signingInput);
            if (!MessageDigest.isEqual(
                    expectedSig.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8))) {
                return Optional.empty();
            }

            byte[] payloadBytes = URL_DECODER.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
            Object expObj = claims.get("exp");
            if (!(expObj instanceof Number expNum)) {
                return Optional.empty();
            }
            long nowSeconds = System.currentTimeMillis() / 1000L;
            if (expNum.longValue() < nowSeconds) {
                return Optional.empty();
            }
            Object subObj = claims.get("sub");
            if (subObj == null) {
                return Optional.empty();
            }
            return Optional.of(Integer.parseInt(subObj.toString()));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    private String sign(String input) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
        byte[] rawHmac = mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
        return URL_ENCODER.encodeToString(rawHmac);
    }

    private static byte[] deriveKeyBytes(String rawSecret) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return sha256.digest((rawSecret == null ? "" : rawSecret).getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 indisponivel.", e);
        }
    }
}
