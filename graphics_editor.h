#ifndef GRAPHICS_EDITOR_H
#define GRAPHICS_EDITOR_H

#define CANVAS_WIDTH 80
#define CANVAS_HEIGHT 25
#define MAX_SHAPES 100

// Shape Types
typedef enum {
    SHAPE_LINE = 1,
    SHAPE_RECTANGLE,
    SHAPE_CIRCLE,
    SHAPE_TRIANGLE
} ShapeType;

// Coordinates are 0-indexed where (0,0) is top-left, x goes right, y goes down

typedef struct {
    int x1, y1;
    int x2, y2;
} LineParams;

typedef struct {
    int x, y;      // Top-left corner
    int width;     // Horizontal width
    int height;    // Vertical height
} RectParams;

typedef struct {
    int cx, cy;    // Center coordinates
    int r;         // Radius
} CircleParams;

typedef struct {
    int x1, y1;
    int x2, y2;
    int x3, y3;
} TriangleParams;

typedef struct {
    int id;        // Unique identifier (1, 2, ...)
    ShapeType type;
    union {
        LineParams line;
        RectParams rect;
        CircleParams circle;
        TriangleParams tri;
    } params;
} Shape;

// Canvas Initialization & Display
void init_canvas(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH]);
void display_canvas(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH]);

// Basic Rasterization Functions
void draw_line(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int x1, int y1, int x2, int y2);
void draw_rectangle(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int x, int y, int w, int h);
void draw_circle(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int cx, int cy, int r);
void draw_triangle(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], int x1, int y1, int x2, int y2, int x3, int y3);

// Shape List Management & Rendering
void render_shapes(char canvas[CANVAS_HEIGHT][CANVAS_WIDTH], Shape shapes[], int count);
const char* get_shape_name(ShapeType type);

#endif // GRAPHICS_EDITOR_H
