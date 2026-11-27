package com.karthi.ecommerce;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import com.karthi.ecommerce.Auth.DataInitializer;

@SpringBootTest
class EcommerceApplicationTests {

	@MockitoBean
	private DataInitializer dataInitializer;

	@Test
	void contextLoads() {
	}

}
