package com.karthi.ecommerce.Config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Minimal OpenAPI configuration – Springdoc automatically scans the REST controllers.
 * Adding a bean makes the Swagger UI available at /swagger-ui.html or /swagger-ui/index.html.
 */
@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("E‑Commerce API")
                        .version("1.0")
                        .description("API documentation for the multi‑vendor e‑commerce platform, including Razorpay payment endpoints."));
    }
}
