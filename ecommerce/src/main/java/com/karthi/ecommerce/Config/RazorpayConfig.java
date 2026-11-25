package com.karthi.ecommerce.Config;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;

/**
 * Configures the Razorpay client using environment variables.
 * The values are read from:
 * razorpay.key.id
 * razorpay.key.secret
 */
@Configuration
public class RazorpayConfig {

    @Value("${razorpay.key.id:}")
    private String keyId;

    @Value("${razorpay.key.secret:}")
    private String keySecret;

@Bean
@Lazy
public RazorpayClient razorpayClient() throws RazorpayException {

    if (keyId == null || keyId.isBlank()
            || keySecret == null || keySecret.isBlank()) {
        throw new IllegalStateException(
                "Razorpay credentials are not configured");
    }

    return new RazorpayClient(keyId, keySecret);
}
}