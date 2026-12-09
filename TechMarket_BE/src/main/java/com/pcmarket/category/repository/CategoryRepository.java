package com.pcmarket.category.repository;

import com.pcmarket.category.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    boolean existsByParentId(Long parentId);

    @Query("SELECT c FROM Category c WHERE c.parent IS NULL ORDER BY c.sortOrder ASC, c.id ASC")
    List<Category> findRootCategories();

    List<Category> findByParentIdOrderBySortOrderAsc(Long parentId);

    @Query("select c from Category c where c.children is empty order by c.sortOrder, c.id")
    List<Category> findLeafCategories();
}
