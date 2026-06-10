#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "graphics_editor.h"

// Global array to store shapes and count of current active shapes
Shape shapes[MAX_SHAPES];
int shape_count = 0;
int next_id = 1; // Auto-incrementing shape ID

// The drawing canvas
char canvas[CANVAS_HEIGHT][CANVAS_WIDTH];

// Clears the standard input buffer to handle invalid entries
void clear_input_buffer() {
    int c;
    while ((c = getchar()) != '\n' && c != EOF);
}

// Prompts for a valid integer within a range [min_val, max_val]
int get_input_int(const char* prompt, int min_val, int max_val) {
    int val;
    while (1) {
        printf("%s", prompt);
        int res = scanf("%d", &val);
        if (res == EOF) {
            printf("\nInput stream closed. Exiting.\n");
            exit(0);
        }
        if (res == 1) {
            if (val >= min_val && val <= max_val) {
                clear_input_buffer();
                return val;
            } else {
                printf("Error: Input must be between %d and %d.\n", min_val, max_val);
            }
        } else {
            printf("Error: Invalid integer. Please enter a valid number.\n");
        }
        clear_input_buffer();
    }
}

// Utility to display all currently stored shapes with their details
void list_shapes() {
    if (shape_count == 0) {
        printf("No shapes have been added yet.\n");
        return;
    }
    printf("\n=== Active Shapes List ===\n");
    printf("%-4s | %-12s | %-50s\n", "ID", "Type", "Parameters");
    printf("------------------------------------------------------------------------\n");
    for (int i = 0; i < shape_count; i++) {
        char params_str[100];
        switch (shapes[i].type) {
            case SHAPE_LINE:
                sprintf(params_str, "Start: (%d, %d), End: (%d, %d)", 
                        shapes[i].params.line.x1, shapes[i].params.line.y1,
                        shapes[i].params.line.x2, shapes[i].params.line.y2);
                break;
            case SHAPE_RECTANGLE:
                sprintf(params_str, "Top-left: (%d, %d), Width: %d, Height: %d", 
                        shapes[i].params.rect.x, shapes[i].params.rect.y,
                        shapes[i].params.rect.width, shapes[i].params.rect.height);
                break;
            case SHAPE_CIRCLE:
                sprintf(params_str, "Center: (%d, %d), Radius: %d", 
                        shapes[i].params.circle.cx, shapes[i].params.circle.cy,
                        shapes[i].params.circle.r);
                break;
            case SHAPE_TRIANGLE:
                sprintf(params_str, "P1: (%d, %d), P2: (%d, %d), P3: (%d, %d)", 
                        shapes[i].params.tri.x1, shapes[i].params.tri.y1,
                        shapes[i].params.tri.x2, shapes[i].params.tri.y2,
                        shapes[i].params.tri.x3, shapes[i].params.tri.y3);
                break;
        }
        printf("%-4d | %-12s | %-50s\n", shapes[i].id, get_shape_name(shapes[i].type), params_str);
    }
    printf("========================================================================\n\n");
}

// Finds the index of a shape in the array by its ID. Returns -1 if not found.
int find_shape_index_by_id(int id) {
    for (int i = 0; i < shape_count; i++) {
        if (shapes[i].id == id) {
            return i;
        }
    }
    return -1;
}

// Prompts user for shape parameters based on its type
void input_shape_parameters(ShapeType type, Shape* shape) {
    shape->type = type;
    switch (type) {
        case SHAPE_LINE:
            printf("\n--- Enter Line Coordinates ---\n");
            shape->params.line.x1 = get_input_int("Enter X1 (0-79): ", 0, CANVAS_WIDTH - 1);
            shape->params.line.y1 = get_input_int("Enter Y1 (0-24): ", 0, CANVAS_HEIGHT - 1);
            shape->params.line.x2 = get_input_int("Enter X2 (0-79): ", 0, CANVAS_WIDTH - 1);
            shape->params.line.y2 = get_input_int("Enter Y2 (0-24): ", 0, CANVAS_HEIGHT - 1);
            break;
        case SHAPE_RECTANGLE:
            printf("\n--- Enter Rectangle Parameters ---\n");
            shape->params.rect.x = get_input_int("Enter Top-Left X (0-79): ", 0, CANVAS_WIDTH - 1);
            shape->params.rect.y = get_input_int("Enter Top-Left Y (0-24): ", 0, CANVAS_HEIGHT - 1);
            shape->params.rect.width = get_input_int("Enter Width (1-80): ", 1, CANVAS_WIDTH);
            shape->params.rect.height = get_input_int("Enter Height (1-25): ", 1, CANVAS_HEIGHT);
            break;
        case SHAPE_CIRCLE:
            printf("\n--- Enter Circle Parameters ---\n");
            shape->params.circle.cx = get_input_int("Enter Center X (0-79): ", 0, CANVAS_WIDTH - 1);
            shape->params.circle.cy = get_input_int("Enter Center Y (0-24): ", 0, CANVAS_HEIGHT - 1);
            shape->params.circle.r = get_input_int("Enter Radius (1-40): ", 1, 40);
            break;
        case SHAPE_TRIANGLE:
            printf("\n--- Enter Triangle Vertices ---\n");
            shape->params.tri.x1 = get_input_int("Enter P1 X (0-79): ", 0, CANVAS_WIDTH - 1);
            shape->params.tri.y1 = get_input_int("Enter P1 Y (0-24): ", 0, CANVAS_HEIGHT - 1);
            shape->params.tri.x2 = get_input_int("Enter P2 X (0-79): ", 0, CANVAS_WIDTH - 1);
            shape->params.tri.y2 = get_input_int("Enter P2 Y (0-24): ", 0, CANVAS_HEIGHT - 1);
            shape->params.tri.x3 = get_input_int("Enter P3 X (0-79): ", 0, CANVAS_WIDTH - 1);
            shape->params.tri.y3 = get_input_int("Enter P3 Y (0-24): ", 0, CANVAS_HEIGHT - 1);
            break;
    }
}

// Menu Flow: Adding a new shape
void menu_add_shape() {
    if (shape_count >= MAX_SHAPES) {
        printf("Error: Maximum shape capacity reached (%d). Delete some shapes first.\n", MAX_SHAPES);
        return;
    }
    
    printf("\nSelect Shape Type to Add:\n");
    printf("1. Line\n");
    printf("2. Rectangle\n");
    printf("3. Circle\n");
    printf("4. Triangle\n");
    printf("5. Back to Main Menu\n");
    
    int choice = get_input_int("Enter selection (1-5): ", 1, 5);
    if (choice == 5) return;
    
    Shape new_shape;
    new_shape.id = next_id++;
    input_shape_parameters((ShapeType)choice, &new_shape);
    
    shapes[shape_count++] = new_shape;
    printf("Shape successfully added with ID: %d!\n", new_shape.id);
}

// Menu Flow: Modifying a shape
void menu_modify_shape() {
    if (shape_count == 0) {
        printf("No shapes available to modify.\n");
        return;
    }
    
    list_shapes();
    int id = get_input_int("Enter the ID of the shape to modify: ", 1, 10000);
    int index = find_shape_index_by_id(id);
    
    if (index == -1) {
        printf("Error: Shape with ID %d not found.\n", id);
        return;
    }
    
    printf("Modifying %s (ID %d)...\n", get_shape_name(shapes[index].type), id);
    input_shape_parameters(shapes[index].type, &shapes[index]);
    printf("Shape ID %d successfully modified!\n", id);
}

// Menu Flow: Deleting a shape
void menu_delete_shape() {
    if (shape_count == 0) {
        printf("No shapes available to delete.\n");
        return;
    }
    
    list_shapes();
    int id = get_input_int("Enter the ID of the shape to delete: ", 1, 10000);
    int index = find_shape_index_by_id(id);
    
    if (index == -1) {
        printf("Error: Shape with ID %d not found.\n", id);
        return;
    }
    
    // Remove the shape by shifting remaining shapes left
    for (int i = index; i < shape_count - 1; i++) {
        shapes[i] = shapes[i + 1];
    }
    shape_count--;
    
    printf("Shape ID %d successfully deleted!\n", id);
}

int main() {
    // Initialize empty canvas
    init_canvas(canvas);
    
    while (1) {
        // Redraw canvas and render all active shapes
        render_shapes(canvas, shapes, shape_count);
        display_canvas(canvas);
        
        printf("====================================================\n");
        printf("                 2D GRAPHICS EDITOR                 \n");
        printf("====================================================\n");
        printf(" Active Shapes: %d / %d\n", shape_count, MAX_SHAPES);
        printf("----------------------------------------------------\n");
        printf(" 1. Add Shape\n");
        printf(" 2. Modify Shape\n");
        printf(" 3. Delete Shape\n");
        printf(" 4. List Active Shapes\n");
        printf(" 5. Clear Canvas (Reset)\n");
        printf(" 6. Exit\n");
        printf("====================================================\n");
        
        int choice = get_input_int("Enter your choice (1-6): ", 1, 6);
        
        switch (choice) {
            case 1:
                menu_add_shape();
                break;
            case 2:
                menu_modify_shape();
                break;
            case 3:
                menu_delete_shape();
                break;
            case 4:
                list_shapes();
                printf("Press Enter to return to main menu...");
                getchar();
                break;
            case 5:
                shape_count = 0;
                printf("Canvas reset. All shapes cleared.\n");
                break;
            case 6:
                printf("Exiting 2D Graphics Editor. Goodbye!\n");
                return 0;
        }
    }
}
