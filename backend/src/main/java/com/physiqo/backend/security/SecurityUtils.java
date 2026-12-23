package com.physiqo.backend.security;

import com.physiqo.backend.exception.ApiExceptions.UnauthorizedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static String getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal() == null) {
            throw new UnauthorizedException("Authentication required");
        }
        String principal = auth.getPrincipal().toString();
        if ("anonymousUser".equals(principal)) {
            throw new UnauthorizedException("Authentication required");
        }
        return principal;
    }
}
