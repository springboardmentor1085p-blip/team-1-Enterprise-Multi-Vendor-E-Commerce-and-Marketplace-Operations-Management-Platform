package com.karthi.ecommerce.Auth;

import java.util.HashSet;
import java.util.Set;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.karthi.ecommerce.Model.Brand;
import com.karthi.ecommerce.Model.Category;
import com.karthi.ecommerce.Model.Role;
import com.karthi.ecommerce.Model.User;
import com.karthi.ecommerce.Model.Vendor;
import com.karthi.ecommerce.Enum.VendorStatus;
import com.karthi.ecommerce.Repository.BrandRepository;
import com.karthi.ecommerce.Repository.CategoryRepository;
import com.karthi.ecommerce.Repository.RoleRepository;
import com.karthi.ecommerce.Repository.UserRepository;
import com.karthi.ecommerce.Repository.VendorRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final VendorRepository vendorRepository;

    public DataInitializer(UserRepository userRepository,
                           RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder,
                           CategoryRepository categoryRepository,
                           BrandRepository brandRepository,
                           VendorRepository vendorRepository) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.vendorRepository = vendorRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        // 1. Ensure essential roles exist
        Role roleAdmin = roleRepository.findByRoleName("ROLE_ADMIN")
                .orElseGet(() -> roleRepository.save(new Role("ROLE_ADMIN")));

        roleRepository.findByRoleName("ROLE_VENDOR")
                .orElseGet(() -> roleRepository.save(new Role("ROLE_VENDOR")));

        roleRepository.findByRoleName("ROLE_CUSTOMER")
                .orElseGet(() -> roleRepository.save(new Role("ROLE_CUSTOMER")));

        // 2. Seed a default Administrator account if one doesn't exist
        String adminEmail = "admin@shopstack.com";
        if (userRepository.findByEmail(adminEmail).isEmpty()) {
            User admin = new User();
            admin.setEmail(adminEmail);
            admin.setFullName("Platform Administrator");
            admin.setPhone("+1234567890");
            admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
            admin.setActive(true);

            Set<Role> roles = new HashSet<>();
            roles.add(roleAdmin);
            admin.setRoles(roles);

            userRepository.save(admin);
            System.out.println(">>> [DataInitializer] Seeded default admin account: " + adminEmail + " (password: Admin@123)");
        }

        // Seed admin@gmail.com and vendor@gmail.com for seamless UI demonstration
        if (userRepository.findByEmail("admin@gmail.com").isEmpty()) {
            User adminUI = new User();
            adminUI.setEmail("admin@gmail.com");
            adminUI.setFullName("Platform Administrator");
            adminUI.setPhone("+1234567891");
            adminUI.setPasswordHash(passwordEncoder.encode("Admin@123"));
            adminUI.setActive(true);
            Set<Role> roles = new HashSet<>();
            roles.add(roleAdmin);
            adminUI.setRoles(roles);
            userRepository.save(adminUI);
        }

        Role roleVendor = roleRepository.findByRoleName("ROLE_VENDOR").orElseGet(() -> roleRepository.save(new Role("ROLE_VENDOR")));
        Role roleCustomer = roleRepository.findByRoleName("ROLE_CUSTOMER").orElseGet(() -> roleRepository.save(new Role("ROLE_CUSTOMER")));
        if (userRepository.findByEmail("vendor@gmail.com").isEmpty()) {
            User vendorUser = new User();
            vendorUser.setEmail("vendor@gmail.com");
            vendorUser.setFullName("Vendor User");
            vendorUser.setPhone("+1234567892");
            vendorUser.setPasswordHash(passwordEncoder.encode("Vendor@123"));
            vendorUser.setActive(true);
            Set<Role> roles = new HashSet<>();
            roles.add(roleVendor);
            roles.add(roleCustomer);
            vendorUser.setRoles(roles);
            User savedVendor = userRepository.save(vendorUser);

            Vendor vendor = new Vendor();
            vendor.setUser(savedVendor);
            vendor.setBusinessName("ShopStack Vendor");
            vendor.setStatus(VendorStatus.APPROVED);
            vendor.setCommissionRate(new java.math.BigDecimal("10.00"));
            vendorRepository.save(vendor);
        }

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
            System.out.println(">>> [DataInitializer] Seeded baseline product categories");
        }

        // 4. Seed baseline brands if none exist
        if (brandRepository.count() == 0) {
            brandRepository.save(new Brand(null, "Sony"));
            brandRepository.save(new Brand(null, "Apple"));
            brandRepository.save(new Brand(null, "Samsung"));
            brandRepository.save(new Brand(null, "Nike"));
            brandRepository.save(new Brand(null, "Logitech"));
            System.out.println(">>> [DataInitializer] Seeded baseline brands");
        }
    }
}
