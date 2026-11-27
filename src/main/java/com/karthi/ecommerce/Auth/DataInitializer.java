package com.karthi.ecommerce.Auth;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.karthi.ecommerce.Model.Brand;
import com.karthi.ecommerce.Model.Category;
import com.karthi.ecommerce.Model.Coupon;
import com.karthi.ecommerce.Model.Role;
import com.karthi.ecommerce.Model.User;
import com.karthi.ecommerce.Model.Vendor;
import com.karthi.ecommerce.Enum.VendorStatus;
import com.karthi.ecommerce.Repository.BrandRepository;
import com.karthi.ecommerce.Repository.CategoryRepository;
import com.karthi.ecommerce.Repository.CouponRepository;
import com.karthi.ecommerce.Repository.RoleRepository;
import com.karthi.ecommerce.Repository.UserRepository;
import com.karthi.ecommerce.Repository.VendorRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final VendorRepository vendorRepository;
    private final CouponRepository couponRepository;

    @Value("${app.seed.admin-email:}")
    private String configuredAdminEmail;

    @Value("${app.seed.admin-password:}")
    private String configuredAdminPassword;

    @Value("${app.seed.vendor-1-email:}")
    private String configuredVendorOneEmail;

    @Value("${app.seed.vendor-1-password:}")
    private String configuredVendorOnePassword;

    @Value("${app.seed.vendor-2-email:}")
    private String configuredVendorTwoEmail;

    @Value("${app.seed.vendor-2-password:}")
    private String configuredVendorTwoPassword;

    @Value("${app.seed.activate-admin-email:}")
    private String activatedAdminEmail;

    @Value("${app.seed.activate-vendor-emails:}")
    private String activatedVendorEmails;

    public DataInitializer(UserRepository userRepository,
                           RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder,
                           CategoryRepository categoryRepository,
                           BrandRepository brandRepository,
                           VendorRepository vendorRepository,
                           CouponRepository couponRepository) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.vendorRepository = vendorRepository;
        this.couponRepository = couponRepository;
    }

    private boolean hasConfiguredValue(String value) {
        return value != null && !value.isBlank();
    }

    private void validateSeedCredentials(String role, String email, String password) {
        boolean hasEmail = hasConfiguredValue(email);
        boolean hasPassword = hasConfiguredValue(password);
        if (hasEmail != hasPassword) {
            throw new IllegalStateException(role + " seed email and password must both be configured.");
        }
        if (hasPassword && !password.matches("(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9])\\S{12,}")) {
            throw new IllegalStateException(role + " seed password must be at least 12 characters and include upper/lowercase, a digit, and a symbol.");
        }
    }

    private void seedAdministrator(String email, String password, Role adminRole) {
        if (!hasConfiguredValue(email)) return;

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        User admin = userRepository.findByEmail(normalizedEmail).orElseGet(() -> {
            User newAdmin = new User();
            newAdmin.setFullName("Platform Administrator");
            return newAdmin;
        });
        admin.setEmail(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setActive(true);
        admin.setRoles(new HashSet<>(Set.of(adminRole)));
        userRepository.save(admin);
        log.info("Configured the bootstrap administrator account.");
    }

    private void seedVendor(String email, String password, String businessName, Role vendorRole, Role customerRole) {
        if (!hasConfiguredValue(email)) return;

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        User vendorUser = userRepository.findByEmail(normalizedEmail).orElseGet(() -> {
            User newVendor = new User();
            newVendor.setFullName(businessName);
            return newVendor;
        });
        vendorUser.setEmail(normalizedEmail);
        vendorUser.setPasswordHash(passwordEncoder.encode(password));
        vendorUser.setActive(true);
        vendorUser.setRoles(new HashSet<>(Set.of(vendorRole, customerRole)));
        User savedVendor = userRepository.save(vendorUser);

        Vendor vendor = vendorRepository.findByUser(savedVendor).orElseGet(Vendor::new);
        vendor.setUser(savedVendor);
        vendor.setBusinessName(businessName);
        vendor.setStatus(VendorStatus.APPROVED);
        vendor.setCommissionRate(new BigDecimal("10.00"));
        vendorRepository.save(vendor);
        log.info("Configured a bootstrap vendor account for store {}.", businessName);
    }

    private void disableLegacyDemoAccount(String email, String seededName, String seededPhone, Set<String> configuredEmails) {
        String normalizedEmail = email.toLowerCase(Locale.ROOT);
        if (configuredEmails.contains(normalizedEmail)) return;

        userRepository.findByEmail(normalizedEmail)
                .filter(user -> seededName.equals(user.getFullName()) && seededPhone.equals(user.getPhone()))
                .ifPresent(user -> {
                    user.setActive(false);
                    user.setPasswordHash(passwordEncoder.encode(java.util.UUID.randomUUID().toString()));
                    userRepository.save(user);
                    log.warn("Disabled a legacy demo account; configure a new bootstrap account using environment variables.");
                });
    }

    private void activateConfiguredTestAccounts(Role adminRole, Role vendorRole) {
        if (hasConfiguredValue(activatedAdminEmail)) {
            String email = activatedAdminEmail.trim().toLowerCase(Locale.ROOT);
            User admin = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalStateException("Configured test administrator does not exist: " + email));
            if (admin.getRoles().stream().noneMatch(role -> adminRole.getRoleName().equals(role.getRoleName()))) {
                throw new IllegalStateException("Configured test administrator is missing ROLE_ADMIN: " + email);
            }
            admin.setActive(true);
            userRepository.save(admin);
        }

        if (!hasConfiguredValue(activatedVendorEmails)) return;
        for (String configuredEmail : activatedVendorEmails.split(",")) {
            String email = configuredEmail.trim().toLowerCase(Locale.ROOT);
            if (email.isBlank()) continue;
            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalStateException("Configured test vendor does not exist: " + email));
            if (user.getRoles().stream().noneMatch(role -> vendorRole.getRoleName().equals(role.getRoleName()))) {
                throw new IllegalStateException("Configured test vendor is missing ROLE_VENDOR: " + email);
            }
            Vendor vendor = vendorRepository.findByUser(user)
                    .orElseThrow(() -> new IllegalStateException("Configured test vendor has no vendor profile: " + email));
            user.setActive(true);
            userRepository.save(user);
            vendor.setStatus(VendorStatus.APPROVED);
            vendorRepository.save(vendor);
        }
    }

    @Override
    public void run(String... args) {
        validateSeedCredentials("Administrator", configuredAdminEmail, configuredAdminPassword);
        validateSeedCredentials("Vendor 1", configuredVendorOneEmail, configuredVendorOnePassword);
        validateSeedCredentials("Vendor 2", configuredVendorTwoEmail, configuredVendorTwoPassword);

        Set<String> configuredEmails = new HashSet<>();
        for (String email : new String[] { configuredAdminEmail, configuredVendorOneEmail, configuredVendorTwoEmail }) {
            if (hasConfiguredValue(email) && !configuredEmails.add(email.trim().toLowerCase(Locale.ROOT))) {
                throw new IllegalStateException("Bootstrap administrator and vendor email addresses must be unique.");
            }
        }
        if (hasConfiguredValue(activatedAdminEmail)) configuredEmails.add(activatedAdminEmail.trim().toLowerCase(Locale.ROOT));
        if (hasConfiguredValue(activatedVendorEmails)) {
            for (String email : activatedVendorEmails.split(",")) {
                if (hasConfiguredValue(email)) configuredEmails.add(email.trim().toLowerCase(Locale.ROOT));
            }
        }

        // 1. Ensure essential roles exist
        Role roleAdmin = roleRepository.findByRoleName("ROLE_ADMIN")
                .orElseGet(() -> roleRepository.save(new Role("ROLE_ADMIN")));

        roleRepository.findByRoleName("ROLE_VENDOR")
                .orElseGet(() -> roleRepository.save(new Role("ROLE_VENDOR")));

        roleRepository.findByRoleName("ROLE_CUSTOMER")
                .orElseGet(() -> roleRepository.save(new Role("ROLE_CUSTOMER")));

        roleRepository.findByRoleName("ROLE_WAREHOUSE_STAFF")
                .orElseGet(() -> roleRepository.save(new Role("ROLE_WAREHOUSE_STAFF")));

        disableLegacyDemoAccount("admin@shopstack.com", "Platform Administrator", "+1234567890", configuredEmails);
        disableLegacyDemoAccount("admin@gmail.com", "Platform Administrator", "+1234567891", configuredEmails);
        disableLegacyDemoAccount("vendor@gmail.com", "Vendor User", "+1234567892", configuredEmails);

        seedAdministrator(configuredAdminEmail, configuredAdminPassword, roleAdmin);

        Role roleVendor = roleRepository.findByRoleName("ROLE_VENDOR").orElseGet(() -> roleRepository.save(new Role("ROLE_VENDOR")));
        Role roleCustomer = roleRepository.findByRoleName("ROLE_CUSTOMER").orElseGet(() -> roleRepository.save(new Role("ROLE_CUSTOMER")));
        seedVendor(configuredVendorOneEmail, configuredVendorOnePassword, "Northstar Goods", roleVendor, roleCustomer);
        seedVendor(configuredVendorTwoEmail, configuredVendorTwoPassword, "Willow & Stone", roleVendor, roleCustomer);
        activateConfiguredTestAccounts(roleAdmin, roleVendor);

        // 3. Seed baseline categories for catalog demonstration if none exist
        if (categoryRepository.count() == 0) {
            Category electronics = new Category();
            electronics.setName("Electronics");
            electronics.setSlug("electronics");
            Category savedElectronics = categoryRepository.save(electronics);

            Category audio = new Category();
            audio.setName("Audio & Headphones");
            audio.setSlug("audio-headphones");
            audio.setParentCategory(savedElectronics);
            categoryRepository.save(audio);

            Category laptops = new Category();
            laptops.setName("Laptops & Computers");
            laptops.setSlug("laptops-computers");
            laptops.setParentCategory(savedElectronics);
            categoryRepository.save(laptops);

            Category fashion = new Category();
            fashion.setName("Fashion");
            fashion.setSlug("fashion");
            categoryRepository.save(fashion);

            Category home = new Category();
            home.setName("Home & Kitchen");
            home.setSlug("home-kitchen");
            categoryRepository.save(home);
            log.info("Seeded baseline product categories");
        }

        // 4. Seed baseline brands if none exist
        if (brandRepository.count() == 0) {
            brandRepository.save(new Brand(null, "Sony"));
            brandRepository.save(new Brand(null, "Apple"));
            brandRepository.save(new Brand(null, "Samsung"));
            brandRepository.save(new Brand(null, "Nike"));
            brandRepository.save(new Brand(null, "Logitech"));
            log.info("Seeded baseline brands");
        }

        // 5. Seed baseline promotional coupons if none exist
        if (couponRepository.count() == 0) {
            Coupon welcome = new Coupon();
            welcome.setCode("WELCOME10");
            welcome.setDescription("10% off up to ₹500 on your order");
            welcome.setDiscountType("PERCENTAGE");
            welcome.setDiscountValue(new BigDecimal("10.00"));
            welcome.setMinOrderAmount(BigDecimal.ZERO);
            welcome.setMaxDiscountAmount(new BigDecimal("500.00"));
            welcome.setPerUserLimit(5);
            welcome.setActive(true);
            couponRepository.save(welcome);

            Coupon save200 = new Coupon();
            save200.setCode("SAVE200");
            save200.setDescription("Flat ₹200 off on orders above ₹999");
            save200.setDiscountType("FIXED");
            save200.setDiscountValue(new BigDecimal("200.00"));
            save200.setMinOrderAmount(new BigDecimal("999.00"));
            save200.setPerUserLimit(5);
            save200.setActive(true);
            couponRepository.save(save200);
            log.info("Seeded baseline coupons: WELCOME10, SAVE200");
        }
    }
}
