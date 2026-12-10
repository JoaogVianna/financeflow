package com.financeflow.dto;

import com.financeflow.entity.Category;

public record CategoryResponse(Long id, String name, String description, String color, String icon) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getDescription(),
                category.getColor(), category.getIcon());
    }
}
