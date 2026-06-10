#include <stdio.h>
#include <assert.h>
#include <string.h>
#include "graphics_editor.h"

// Helper to check if a specific coordinate is drawn as an asterisk
int is_drawn(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int x, int y) {
    if (x < 0 || x >= CANVAS_WIDTH || y < 0 || y >= CANVAS_HEIGHT) return 0;
    return canvas[y][x] == '*';
}

void test_init_canvas() {
    char test_canvas[CANVAS_HEIGHT][CANVAS_WIDTH];
    init_canvas(test_canvas);
    for (int r = 0; r < CANVAS_HEIGHT; r++) {
        for (int c = 0; c < CANVAS_WIDTH; c++) {
            assert(test_canvas[r][c] == '_');
        }
    }
    printf("test_init_canvas PASSED\n");
}

void test_draw_line() {
    char test_canvas[CANVAS_HEIGHT][CANVAS_WIDTH];
    init_canvas(test_canvas);
    
    // Draw a horizontal line from (5,5) to (10,5)
    draw_line(test_canvas, 5, 5, 10, 5);
    
    for (int x = 5; x <= 10; x++) {
        assert(is_drawn(test_canvas, x, 5));
    }
    assert(!is_drawn(test_canvas, 4, 5));
    assert(!is_drawn(test_canvas, 11, 5));
    
    // Draw a vertical line from (20,10) to (20,15)
    draw_line(test_canvas, 20, 10, 20, 15);
    for (int y = 10; y <= 15; y++) {
        assert(is_drawn(test_canvas, 20, y));
    }
    
    printf("test_draw_line PASSED\n");
}

void test_draw_rectangle() {
    char test_canvas[CANVAS_HEIGHT][CANVAS_WIDTH];
    init_canvas(test_canvas);
    
    // Draw rectangle at (10, 10) with width 5, height 4
    draw_rectangle(test_canvas, 10, 10, 5, 4);
    
    // Check top border
    for (int x = 10; x < 15; x++) assert(is_drawn(test_canvas, x, 10));
    // Check bottom border
    for (int x = 10; x < 15; x++) assert(is_drawn(test_canvas, x, 13));
    // Check left border
    for (int y = 10; y < 14; y++) assert(is_drawn(test_canvas, 10, y));
    // Check right border
    for (int y = 10; y < 14; y++) assert(is_drawn(test_canvas, 14, y));
    
    // Check inner pixel is empty
    assert(!is_drawn(test_canvas, 12, 11));
    assert(!is_drawn(test_canvas, 12, 12));
    
    printf("test_draw_rectangle PASSED\n");
}

void test_draw_circle() {
    char test_canvas[CANVAS_HEIGHT][CANVAS_WIDTH];
    init_canvas(test_canvas);
    
    // Draw circle at center (15, 15) with radius 3
    draw_circle(test_canvas, 15, 15, 3);
    
    // Verify outer bounds
    assert(is_drawn(test_canvas, 15, 18)); // bottom point (15, 15+3)
    assert(is_drawn(test_canvas, 15, 12)); // top point (15, 15-3)
    assert(is_drawn(test_canvas, 18, 15)); // right point (15+3, 15)
    assert(is_drawn(test_canvas, 12, 15)); // left point (15-3, 15)
    
    // Center should not be drawn
    assert(!is_drawn(test_canvas, 15, 15));
    
    printf("test_draw_circle PASSED\n");
}

void test_draw_triangle() {
    char test_canvas[CANVAS_HEIGHT][CANVAS_WIDTH];
    init_canvas(test_canvas);
    
    // Draw triangle with vertices (10,10), (10,15), (15,10)
    draw_triangle(test_canvas, 10, 10, 10, 15, 15, 10);
    
    // Verify vertices are drawn
    assert(is_drawn(test_canvas, 10, 10));
    assert(is_drawn(test_canvas, 10, 15));
    assert(is_drawn(test_canvas, 15, 10));
    
    printf("test_draw_triangle PASSED\n");
}

int main() {
    printf("Running automated C verification tests...\n");
    test_init_canvas();
    test_draw_line();
    test_draw_rectangle();
    test_draw_circle();
    test_draw_triangle();
    printf("\n===================================\n");
    printf("  ALL GRAPHICS TESTS PASSED!\n");
    printf("===================================\n");
    return 0;
}
