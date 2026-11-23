package com.karthi.ecommerce.Controller;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.mockito.ArgumentMatchers.any;
import org.mockito.Mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import com.karthi.ecommerce.DTO.BrandRequestDto;
import com.karthi.ecommerce.Model.Brand;
import com.karthi.ecommerce.Repository.BrandRepository;

@ExtendWith(MockitoExtension.class)
class BrandControllerTest {

    @Mock
    private BrandRepository brandRepository;

    private BrandController brandController;

    @BeforeEach
    void setUp() {
        brandController = new BrandController(brandRepository);
    }

    @Test
    void testGetAllBrands_Success() {
        Brand brand1 = new Brand(1L, "Sony");
        Brand brand2 = new Brand(2L, "Apple");
        when(brandRepository.findAll()).thenReturn(List.of(brand1, brand2));

        ResponseEntity<List<Brand>> response = brandController.getAllBrands();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(2, response.getBody().size());
        assertEquals("Sony", response.getBody().get(0).getName());
        verify(brandRepository).findAll();
    }

    @Test
    void testGetBrandById_Found() {
        Brand brand = new Brand(1L, "Sony");
        when(brandRepository.findById(1L)).thenReturn(Optional.of(brand));

        ResponseEntity<Brand> response = brandController.getBrandById(1L);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("Sony", response.getBody().getName());
        verify(brandRepository).findById(1L);
    }

    @Test
    void testGetBrandById_NotFound() {
        when(brandRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseEntity<Brand> response = brandController.getBrandById(99L);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        verify(brandRepository).findById(99L);
    }

    @Test
    void testCreateBrand_Success() {
        BrandRequestDto request = new BrandRequestDto("Bose");
        Brand saved = new Brand(10L, "Bose");
        when(brandRepository.save(any(Brand.class))).thenReturn(saved);

        ResponseEntity<Brand> response = brandController.createBrand(request);

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(10L, response.getBody().getBrandId());
        assertEquals("Bose", response.getBody().getName());
        verify(brandRepository).save(any(Brand.class));
    }
}
