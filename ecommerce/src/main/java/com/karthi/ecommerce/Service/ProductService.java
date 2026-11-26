package com.karthi.ecommerce.Service;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;

import com.karthi.ecommerce.Enum.MovementType;
import com.karthi.ecommerce.Enum.ProductStatus;
import com.karthi.ecommerce.Enum.VendorStatus;
import com.karthi.ecommerce.DTO.PageResponse;
import com.karthi.ecommerce.DTO.ProductRequestDto;
import com.karthi.ecommerce.DTO.ProductResponseDto;
import com.karthi.ecommerce.DTO.ProductUpdateRequestDto;
import com.karthi.ecommerce.Model.Brand;
import com.karthi.ecommerce.Model.Category;
import com.karthi.ecommerce.Model.Inventory;
import com.karthi.ecommerce.Model.Product;
import com.karthi.ecommerce.Model.ProductImage;
import com.karthi.ecommerce.Model.ProductVariant;
import com.karthi.ecommerce.Model.StockMovement;
import com.karthi.ecommerce.Model.Vendor;
import com.karthi.ecommerce.Model.Warehouse;
import com.karthi.ecommerce.Repository.BrandRepository;
import com.karthi.ecommerce.Repository.CategoryRepository;
import com.karthi.ecommerce.Repository.InventoryRepository;
import com.karthi.ecommerce.Repository.ProductImageRepository;
import com.karthi.ecommerce.Repository.ProductRepository;
import com.karthi.ecommerce.Repository.ProductVariantRepository;
import com.karthi.ecommerce.Repository.StockMovementRepository;
import com.karthi.ecommerce.Repository.VendorRepository;
import com.karthi.ecommerce.Repository.WarehouseRepository;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductImageRepository imageRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final VendorRepository vendorRepository;
    private final WarehouseRepository warehouseRepository;
    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository stockMovementRepository;

    public ProductService(ProductRepository productRepository,
                          ProductVariantRepository variantRepository,
                          ProductImageRepository imageRepository,
                          CategoryRepository categoryRepository,
                          BrandRepository brandRepository,
                          VendorRepository vendorRepository,
                          WarehouseRepository warehouseRepository,
                          InventoryRepository inventoryRepository,
                          StockMovementRepository stockMovementRepository) {
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.imageRepository = imageRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.vendorRepository = vendorRepository;
        this.warehouseRepository = warehouseRepository;
        this.inventoryRepository = inventoryRepository;
        this.stockMovementRepository = stockMovementRepository;
    }

    // ─── Create Product (Milestone 1 + Milestone 2: PENDING_APPROVAL) ─────────────

    @Transactional
    public ProductResponseDto createProduct(Long vendorUserId, ProductRequestDto dto) {
        Vendor vendor = vendorRepository.findByUserUserId(vendorUserId)
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found for user: " + vendorUserId));

        // Security check: Only approved vendors can create products
        if (vendor.getStatus() != VendorStatus.APPROVED) {
            throw new AccessDeniedException("Vendor store status is " + vendor.getStatus() + ". Only approved vendors can create products.");
        }

        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + dto.getCategoryId()));

        Brand brand = null;
        if (dto.getBrandId() != null) {
            brand = brandRepository.findById(dto.getBrandId()).orElse(null);
        }

        Product product = new Product();
        product.setVendor(vendor);
        product.setCategory(category);
        product.setBrand(brand);
        product.setName(dto.getName());
        product.setDescription(dto.getDescription());
        // Milestone 2 Requirement: New products start in PENDING_APPROVAL status
        product.setStatus(ProductStatus.PENDING_APPROVAL);

        Product savedProduct = productRepository.save(product);

        // Images
        if (dto.getImageUrls() != null && !dto.getImageUrls().isEmpty()) {
            int sortOrder = 1;
            for (String url : dto.getImageUrls()) {
                ProductImage img = new ProductImage();
                img.setProduct(savedProduct);
                img.setImageUrl(url);
                img.setSortOrder(sortOrder++);
                imageRepository.save(img);
            }
        }

        // Variants & Stock
        if (dto.getVariants() != null && !dto.getVariants().isEmpty()) {
            for (ProductRequestDto.VariantRequestDto varDto : dto.getVariants()) {
                ProductVariant variant = new ProductVariant();
                variant.setProduct(savedProduct);
                variant.setSku(varDto.getSku());
                variant.setVariantName(varDto.getVariantName());
                variant.setAttributesJson(varDto.getAttributesJson());
                variant.setPrice(varDto.getPrice());
                variant.setActive(true);
                ProductVariant savedVariant = variantRepository.save(variant);

                if (varDto.getInitialStock() != null && varDto.getInitialStock() > 0) {
                    Warehouse warehouse = null;
                    if (varDto.getWarehouseId() != null) {
                        warehouse = warehouseRepository.findById(varDto.getWarehouseId()).orElse(null);
                    }
                    if (warehouse == null) {
                        List<Warehouse> activeWarehouses = warehouseRepository.findByIsActiveTrue();
                        if (activeWarehouses.isEmpty()) {
                            Warehouse defaultWh = new Warehouse();
                            defaultWh.setName("Main Central Warehouse");
                            defaultWh.setActive(true);
                            warehouse = warehouseRepository.save(defaultWh);
                        } else {
                            warehouse = activeWarehouses.get(0);
                        }
                    }

                    Inventory inventory = new Inventory();
                    inventory.setWarehouse(warehouse);
                    inventory.setVariant(savedVariant);
                    inventory.setQuantityOnHand(varDto.getInitialStock());
                    inventory.setQuantityReserved(0);
                    inventory.setReorderLevel(10);
                    inventory.setUpdatedAt(OffsetDateTime.now());
                    Inventory savedInv = inventoryRepository.save(inventory);

                    StockMovement sm = new StockMovement();
                    sm.setInventory(savedInv);
                    sm.setMovementType(MovementType.INBOUND);
                    sm.setQuantityDelta(varDto.getInitialStock());
                    sm.setReferenceType("INITIAL_STOCK");
                    sm.setReferenceId(savedVariant.getVariantId());
                    sm.setChangedByUser(vendor.getUser());
                    stockMovementRepository.save(sm);
                }
            }
        }

        return getProductById(savedProduct.getProductId());
    }

    // ─── Milestone 2 Task 2.1: Product Update & Soft Deletion ────────────────────

    @Transactional
    public ProductResponseDto updateProduct(Long vendorUserId, Long productId, ProductUpdateRequestDto dto, boolean isAdmin) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));

        // Security check: Vendor A cannot update a product belonging to Vendor B
        if (!isAdmin) {
            Vendor vendor = vendorRepository.findByUserUserId(vendorUserId)
                    .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found for user: " + vendorUserId));
            if (vendor.getStatus() != VendorStatus.APPROVED) {
                throw new AccessDeniedException("Vendor store status is " + vendor.getStatus() + ". Only approved vendors can update products.");
            }
            if (!product.getVendor().getVendorId().equals(vendor.getVendorId())) {
                throw new AccessDeniedException("You do not have permission to update this product");
            }
        }

        if (dto.getName() != null && !dto.getName().isBlank()) {
            product.setName(dto.getName());
        }
        if (dto.getDescription() != null) {
            product.setDescription(dto.getDescription());
        }
        if (dto.getCategoryId() != null) {
            Category category = categoryRepository.findById(dto.getCategoryId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found: " + dto.getCategoryId()));
            product.setCategory(category);
        }
        if (dto.getBrandId() != null) {
            Brand brand = brandRepository.findById(dto.getBrandId()).orElse(null);
            product.setBrand(brand);
        }

        // When a vendor updates a product, if it was rejected or approved, reset to PENDING_APPROVAL
        if (!isAdmin && product.getStatus() != ProductStatus.PENDING_APPROVAL) {
            product.setStatus(ProductStatus.PENDING_APPROVAL);
            product.setAdminNotes(null); // Clear previous rejection/approval notes
        }

        Product savedProduct = productRepository.save(product);

        // Update images if provided
        if (dto.getImageUrls() != null) {
            imageRepository.deleteByProduct_ProductId(savedProduct.getProductId());
            int sortOrder = 1;
            for (String url : dto.getImageUrls()) {
                ProductImage img = new ProductImage();
                img.setProduct(savedProduct);
                img.setImageUrl(url);
                img.setSortOrder(sortOrder++);
                imageRepository.save(img);
            }
        }

        // Update / Add variants if provided
        if (dto.getVariants() != null && !dto.getVariants().isEmpty()) {
            for (ProductUpdateRequestDto.VariantUpdateRequestDto varDto : dto.getVariants()) {
                ProductVariant variant;
                if (varDto.getVariantId() != null) {
                    variant = variantRepository.findById(varDto.getVariantId())
                            .orElseThrow(() -> new IllegalArgumentException("Variant not found: " + varDto.getVariantId()));
                    // IDOR Prevention: Ensure variant belongs to this product!
                    if (!variant.getProduct().getProductId().equals(savedProduct.getProductId())) {
                        throw new AccessDeniedException("Variant " + varDto.getVariantId() + " does not belong to this product");
                    }
                } else {
                    variant = new ProductVariant();
                    variant.setProduct(savedProduct);
                }

                if (varDto.getSku() != null && !varDto.getSku().isBlank()) {
                    variant.setSku(varDto.getSku());
                }
                if (varDto.getVariantName() != null) {
                    variant.setVariantName(varDto.getVariantName());
                }
                if (varDto.getAttributesJson() != null) {
                    variant.setAttributesJson(varDto.getAttributesJson());
                }
                if (varDto.getPrice() != null) {
                    variant.setPrice(varDto.getPrice());
                }
                if (varDto.getIsActive() != null) {
                    variant.setActive(varDto.getIsActive());
                }

                variantRepository.save(variant);
            }
        }

        return getProductById(savedProduct.getProductId());
    }

    @Transactional
    public ProductResponseDto deleteProduct(Long vendorUserId, Long productId, boolean isAdmin) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));

        // Security check: Vendor A cannot delete Vendor B's product
        if (!isAdmin) {
            Vendor vendor = vendorRepository.findByUserUserId(vendorUserId)
                    .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found for user: " + vendorUserId));
            if (!product.getVendor().getVendorId().equals(vendor.getVendorId())) {
                throw new AccessDeniedException("You do not have permission to delete this product");
            }
        }

        // Soft deletion: set status = INACTIVE rather than hard deletion
        product.setStatus(ProductStatus.INACTIVE);
        Product savedProduct = productRepository.save(product);
        return mapToDto(savedProduct);
    }

    // ─── Milestone 2 Task 2.2: Product Approval Workflow (Admin Review) ──────────

    @Transactional
    public ProductResponseDto updateProductStatus(Long productId, ProductStatus newStatus, String notes) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));

        product.setStatus(newStatus);
        if (notes != null) {
            product.setAdminNotes(notes);
        }
        Product savedProduct = productRepository.save(product);
        return mapToDto(savedProduct);
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDto> getPendingProducts() {
        return productRepository.findByStatus(ProductStatus.PENDING_APPROVAL).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDto> getAdminProducts(ProductStatus status) {
        List<Product> products = (status != null)
                ? productRepository.findByStatus(status)
                : productRepository.findAll();
        return products.stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    // ─── Milestone 2 Task 2.3: Pagination & Multi-Field Filtering ────────────────

    @Transactional(readOnly = true)
    public PageResponse<ProductResponseDto> getProductsWithFilters(
            Long categoryId,
            Long brandId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String keyword,
            Boolean inStockOnly,
            Pageable pageable) {

        boolean hasFilter = (categoryId != null) || (brandId != null) || (minPrice != null)
                || (maxPrice != null) || (keyword != null && !keyword.isBlank())
                || (inStockOnly != null && inStockOnly);

        Page<Product> page;
        if (!hasFilter) {
            page = productRepository.findByStatus(ProductStatus.APPROVED, pageable);
        } else {
            Specification<Product> spec = (root, query, cb) -> {
                List<Predicate> predicates = new ArrayList<>();
                predicates.add(cb.equal(root.get("status"), ProductStatus.APPROVED));

                if (categoryId != null) {
                    predicates.add(cb.equal(root.get("category").get("categoryId"), categoryId));
                }
                if (brandId != null) {
                    predicates.add(cb.equal(root.get("brand").get("brandId"), brandId));
                }
                if (keyword != null && !keyword.isBlank()) {
                    String pattern = "%" + keyword.trim().toLowerCase() + "%";
                    Predicate nameLike = cb.like(cb.lower(root.get("name")), pattern);
                    Predicate descLike = cb.like(cb.lower(root.get("description")), pattern);
                    predicates.add(cb.or(nameLike, descLike));
                }
                if (minPrice != null || maxPrice != null) {
                    Join<Product, ProductVariant> variantJoin = root.join("variants", JoinType.LEFT);
                    if (query != null) {
                        query.distinct(true);
                    }
                    if (minPrice != null) {
                        predicates.add(cb.greaterThanOrEqualTo(variantJoin.get("price"), minPrice));
                    }
                    if (maxPrice != null) {
                        predicates.add(cb.lessThanOrEqualTo(variantJoin.get("price"), maxPrice));
                    }
                }
                return cb.and(predicates.toArray(new Predicate[0]));
            };
            page = productRepository.findAll(spec, pageable);
        }

        Page<ProductResponseDto> dtoPage = page.map(this::mapToDto);
        return PageResponse.from(dtoPage);
    }

    // ─── Query Endpoints ─────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public ProductResponseDto getProductById(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));
        return mapToDto(product);
    }

    @Transactional(readOnly = true)
    public ProductResponseDto getApprovedProductById(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));
        if (product.getStatus() != ProductStatus.APPROVED) {
            throw new IllegalArgumentException("Product not found: " + productId);
        }
        return mapToDto(product);
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDto> getAllProducts() {
        return productRepository.findByStatus(ProductStatus.APPROVED).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDto> getProductsByCategory(Long categoryId) {
        return productRepository.findByCategory_CategoryId(categoryId).stream()
                .filter(p -> p.getStatus() == ProductStatus.APPROVED)
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDto> searchProducts(String keyword) {
        return productRepository.searchProducts(keyword).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDto> getVendorProducts(Long vendorUserId) {
        Vendor vendor = vendorRepository.findByUserUserId(vendorUserId)
                .orElseThrow(() -> new IllegalArgumentException("Vendor profile not found"));
        return productRepository.findByVendor_VendorId(vendor.getVendorId()).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public ProductResponseDto mapToDto(Product p) {
        List<ProductVariant> variants = variantRepository.findByProduct_ProductId(p.getProductId());
        List<ProductImage> images = imageRepository.findByProduct_ProductIdOrderBySortOrderAsc(p.getProductId());

        List<ProductResponseDto.VariantResponseDto> variantDtos = variants.stream().map(v -> {
            Long availableStock = inventoryRepository.getTotalAvailableQuantityForVariant(v.getVariantId());
            return ProductResponseDto.VariantResponseDto.builder()
                    .variantId(v.getVariantId())
                    .sku(v.getSku())
                    .variantName(v.getVariantName())
                    .attributesJson(v.getAttributesJson())
                    .price(v.getPrice())
                    .isActive(v.isActive())
                    .availableStock(availableStock != null ? availableStock.intValue() : 0)
                    .build();
        }).collect(Collectors.toList());

        List<String> imageUrls = images.stream().map(ProductImage::getImageUrl).collect(Collectors.toList());

        return ProductResponseDto.builder()
                .productId(p.getProductId())
                .vendorId(p.getVendor() != null ? p.getVendor().getVendorId() : null)
                .vendorBusinessName(p.getVendor() != null ? p.getVendor().getBusinessName() : null)
                .categoryId(p.getCategory() != null ? p.getCategory().getCategoryId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .brandId(p.getBrand() != null ? p.getBrand().getBrandId() : null)
                .brandName(p.getBrand() != null ? p.getBrand().getName() : null)
                .name(p.getName())
                .description(p.getDescription())
                .status(p.getStatus() != null ? p.getStatus().name() : null)
                .adminNotes(p.getAdminNotes())
                .averageRating(p.getAverageRating() != null ? p.getAverageRating() : BigDecimal.ZERO)
                .reviewCount(p.getReviewCount() != null ? p.getReviewCount() : 0)
                .variants(variantDtos)
                .imageUrls(imageUrls)
                .createdAt(p.getCreatedAt())
                .build();
    }

    @Transactional
    public ProductResponseDto updateProductRating(Long productId, BigDecimal newRating, int reviewCount) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));
        product.setAverageRating(newRating);
        product.setReviewCount(reviewCount);
        return mapToDto(productRepository.save(product));
    }
}

