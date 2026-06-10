#include "graphics_editor.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

// Initializes the canvas with underscores '_'
void init_canvas(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH]) {
    for (int r = 0; r < CANVAS_HEIGHT; r++) {
        for (int c = 0; c < CANVAS_WIDTH; c++) {
            canvas[r][c] = '_';
        }
    }
}

// Displays the canvas with row and column index rulers
void display_canvas(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH]) {
    printf("\n");
    
    // 1. Print tens digit of column numbers
    printf("     "); // Space for row labels "XX | "
    for (int c = 0; c < CANVAS_WIDTH; c++) {
        if (c % 10 == 0) {
            printf("%d", c / 10);
        } else {
            printf(" ");
        }
    }
    printf("\n");

    // 2. Print units digit of column numbers
    printf("     ");
    for (int c = 0; c < CANVAS_WIDTH; c++) {
        printf("%d", c % 10);
    }
    printf("\n");

    // 3. Print top boundary line
    printf("   +");
    for (int c = 0; c < CANVAS_WIDTH; c++) {
        printf("-");
    }
    printf("+\n");

    // 4. Print canvas rows with row labels
    for (int r = 0; r < CANVAS_HEIGHT; r++) {
        printf("%02d |", r);
        for (int c = 0; c < CANVAS_WIDTH; c++) {
            // We can optionally add spaces between characters to make the aspect ratio 
            // closer to 1:1, but the requirement specifies "use a 2D array of characters" 
            // and "display the picture". Standard print of each character is perfect.
            printf("%c", canvas[r][c]);
        }
        printf("|\n");
    }

    // 5. Print bottom boundary line
    printf("   +");
    for (int c = 0; c < CANVAS_WIDTH; c++) {
        printf("-");
    }
    printf("+\n\n");
}

// Bresenham's Line Algorithm
void draw_line(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int x1, int y1, int x2, int y2) {
    int dx = abs(x2 - x1);
    int dy = abs(y2 - y1);
    int sx = (x1 < x2) ? 1 : -1;
    int sy = (y1 < y2) ? 1 : -1;
    int err = dx - dy;

    while (1) {
        // Plot the point if inside canvas bounds
        if (x1 >= 0 && x1 < CANVAS_WIDTH && y1 >= 0 && y1 < CANVAS_HEIGHT) {
            canvas[y1][x1] = '*';
        }
        
        if (x1 == x2 && y1 == y2) {
            break;
        }
        
        int e2 = 2 * err;
        if (e2 > -dy) {
            err -= dy;
            x1 += sx;
        }
        if (e2 < dx) {
            err += dx;
            y1 += sy;
        }
    }
}

// Draws a rectangle outline using the top-left corner (x,y), width, and height
void draw_rectangle(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int x, int y, int w, int h) {
    if (w <= 0 || h <= 0) return;
    
    // Top border
    draw_line(canvas, x, y, x + w - 1, y);
    // Bottom border
    draw_line(canvas, x, y + h - 1, x + w - 1, y + h - 1);
    // Left border
    draw_line(canvas, x, y, x, y + h - 1);
    // Right border
    draw_line(canvas, x + w - 1, y, x + w - 1, y + h - 1);
}

// Midpoint Circle Algorithm (Bresenham's Circle)
void draw_circle(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int cx, int cy, int r) {
    if (r < 0) return;
    
    int x = 0;
    int y = r;
    int d = 3 - 2 * r;

    // Helper macro to plot symmetric points safely
    #define PLOT(px, py) do { \
        if ((px) >= 0 && (px) < CANVAS_WIDTH && (py) >= 0 && (py) < CANVAS_HEIGHT) { \
            canvas[py][px] = '*'; \
        } \
    } while(0)

    while (y >= x) {
        PLOT(cx + x, cy + y);
        PLOT(cx - x, cy + y);
        PLOT(cx + x, cy - y);
        PLOT(cx - x, cy - y);
        PLOT(cx + y, cy + x);
        PLOT(cx - y, cy + x);
        PLOT(cx + y, cy - x);
        PLOT(cx - y, cy - x);

        if (d < 0) {
            d = d + 4 * x + 6;
        } else {
            d = d + 4 * (x - y) + 10;
            y--;
        }
        x++;
    }
    #undef PLOT
}

// Draws a triangle outline by drawing lines between three vertices
void draw_triangle(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int x1, int y1, int x2, int y2, int x3, int y3) {
    draw_line(canvas, x1, y1, x2, y2);
    draw_line(canvas, x2, y2, x3, y3);
    draw_line(canvas, x3, y3, x1, y1);
}

// Clears the canvas and redraws all active shapes sequentially
void render_shapes(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], Shape shapes[], int count) {
    init_canvas(canvas);
    for (int i = 0; i < count; i++) {
        switch (shapes[i].type) {
            case SHAPE_LINE:
                draw_line(canvas, shapes[i].params.line.x1, shapes[i].params.line.y1,
                                  shapes[i].params.line.x2, shapes[i].params.line.y2);
                break;
            case SHAPE_RECTANGLE:
                draw_rectangle(canvas, shapes[i].params.rect.x, shapes[i].params.rect.y,
                                       shapes[i].params.rect.width, shapes[i].params.rect.height);
                break;
            case SHAPE_CIRCLE:
                draw_circle(canvas, shapes[i].params.circle.cx, shapes[i].params.circle.cy,
                                    shapes[i].params.circle.r);
                break;
            case SHAPE_TRIANGLE:
                draw_triangle(canvas, shapes[i].params.tri.x1, shapes[i].params.tri.y1,
                                      shapes[i].params.tri.x2, shapes[i].params.tri.y2,
                                      shapes[i].params.tri.x3, shapes[i].params.tri.y3);
                break;
        }
    }
}

// Return human-readable shape type name
const char* get_shape_name(ShapeType type) {
    switch (type) {
        case SHAPE_LINE:      return "Line";
        case SHAPE_RECTANGLE: return "Rectangle";
        case SHAPE_CIRCLE:    return "Circle";
        case SHAPE_TRIANGLE:  return "Triangle";
        default:              return "Unknown";
    }
}
