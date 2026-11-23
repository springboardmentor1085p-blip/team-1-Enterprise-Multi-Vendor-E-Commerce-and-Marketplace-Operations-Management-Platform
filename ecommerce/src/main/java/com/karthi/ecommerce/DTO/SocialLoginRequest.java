package com.karthi.ecommerce.DTO;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SocialLoginRequest(
    @NotBlank @Email String email,
    String fullName,
    String provider
) {}
