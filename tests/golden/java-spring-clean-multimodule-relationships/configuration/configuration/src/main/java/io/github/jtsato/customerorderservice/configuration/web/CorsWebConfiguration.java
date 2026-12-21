package io.github.jtsato.customerorderservice.configuration.web;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@EnableConfigurationProperties(CorsProperties.class)
public class CorsWebConfiguration {
    @Bean
    public WebMvcConfigurer corsConfigurer(CorsProperties properties) {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                CorsRegistration registration = registry.addMapping("/**")
                    .allowedOrigins(properties.allowedOrigins().toArray(String[]::new))
                    .allowedMethods(properties.allowedMethods().toArray(String[]::new))
                    .allowedHeaders(properties.allowedHeaders().toArray(String[]::new))
                    .allowCredentials(properties.allowCredentials())
                    .maxAge(properties.maxAge());

                if (!properties.exposedHeaders().isEmpty()) {
                    registration.exposedHeaders(properties.exposedHeaders().toArray(String[]::new));
                }
            }
        };
    }
}
