#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface VidCraftAppDelegate : NSObject <NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate>
@property (strong) NSWindow *window;
@property (strong) WKWebView *webView;
@property (strong) NSTask *sidecarTask;
@end

@implementation VidCraftAppDelegate

- (void)applicationDidFinishLaunching:(NSNotification *)aNotification {
    // 1. Setup Standard macOS Menus
    [self setupMenuBar];

    // 2. Start Sidecar daemon if not active
    [self ensureSidecarRunning];

    // 3. Configure WebKit
    WKWebViewConfiguration *config = [[WKWebViewConfiguration alloc] init];
    [config.preferences setValue:@YES forKey:@"allowFileAccessFromFileURLs"];
    [config setValue:@YES forKey:@"allowUniversalAccessFromFileURLs"];
    [config.preferences setValue:@YES forKey:@"developerExtrasEnabled"];
    config.preferences.javaScriptCanOpenWindowsAutomatically = YES;

    // 4. Create Native Window with Unified Full-Size Titlebar
    NSRect frame = NSMakeRect(100, 100, 1440, 900);
    NSWindowStyleMask style = NSWindowStyleMaskTitled |
                              NSWindowStyleMaskClosable |
                              NSWindowStyleMaskMiniaturizable |
                              NSWindowStyleMaskResizable |
                              NSWindowStyleMaskFullSizeContentView;

    self.window = [[NSWindow alloc] initWithContentRect:frame
                                              styleMask:style
                                                backing:NSBackingStoreBuffered
                                                  defer:NO];
    self.window.title = @"VidCraft";
    self.window.titleVisibility = NSWindowTitleHidden;
    self.window.titlebarAppearsTransparent = YES;
    self.window.minSize = NSMakeSize(1000, 680);
    self.window.delegate = self;
    [self.window center];

    // Native Window Appearance
    self.window.appearance = [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    self.window.backgroundColor = [NSColor colorWithCalibratedRed:0.04 green:0.04 blue:0.05 alpha:1.0];

    // 5. Initialize WebKit View
    self.webView = [[WKWebView alloc] initWithFrame:self.window.contentView.bounds configuration:config];
    self.webView.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    self.webView.navigationDelegate = self;
    self.webView.UIDelegate = self;
    [self.webView setValue:@NO forKey:@"drawsBackground"];
    [self.window.contentView addSubview:self.webView];

    // 6. Locate and Load frontend/index.html
    NSString *resourcePath = [[NSBundle mainBundle] resourcePath];
    NSString *indexPath = [resourcePath stringByAppendingPathComponent:@"frontend/index.html"];

    if (![[NSFileManager defaultManager] fileExistsAtPath:indexPath]) {
        // Fallback for development run outside .app bundle
        indexPath = @"/Users/snehashis/Projects/videoai/frontend/index.html";
        resourcePath = @"/Users/snehashis/Projects/videoai";
    }

    NSURL *indexURL = [NSURL fileURLWithPath:indexPath];
    NSURL *readAccessURL = [NSURL fileURLWithPath:resourcePath];

    NSLog(@"[VidCraft Native] Loading Studio UI from: %@", indexURL.path);
    [self.webView loadFileURL:indexURL allowingReadAccessToURL:readAccessURL];

    // 7. Present Window
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}

- (void)setupMenuBar {
    NSMenu *mainMenu = [[NSMenu alloc] init];

    // VidCraft App Menu
    NSMenuItem *appMenuItem = [[NSMenuItem alloc] init];
    [mainMenu addItem:appMenuItem];
    NSMenu *appMenu = [[NSMenu alloc] initWithTitle:@"VidCraft"];
    appMenuItem.submenu = appMenu;

    [appMenu addItemWithTitle:@"About VidCraft" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [appMenu addItem:[NSMenuItem separatorItem]];
    [appMenu addItemWithTitle:@"Hide VidCraft" action:@selector(hide:) keyEquivalent:@"h"];
    NSMenuItem *hideOthers = [appMenu addItemWithTitle:@"Hide Others" action:@selector(hideOtherApplications:) keyEquivalent:@"h"];
    hideOthers.keyEquivalentModifierMask = NSEventModifierFlagOption | NSEventModifierFlagCommand;
    [appMenu addItemWithTitle:@"Show All" action:@selector(unhideAllApplications:) keyEquivalent:@""];
    [appMenu addItem:[NSMenuItem separatorItem]];
    [appMenu addItemWithTitle:@"Quit VidCraft" action:@selector(terminate:) keyEquivalent:@"q"];

    // Edit Menu (Crucial for Copy, Paste, Select All inside web inputs)
    NSMenuItem *editMenuItem = [[NSMenuItem alloc] init];
    [mainMenu addItem:editMenuItem];
    NSMenu *editMenu = [[NSMenu alloc] initWithTitle:@"Edit"];
    editMenuItem.submenu = editMenu;

    [editMenu addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
    [editMenu addItemWithTitle:@"Redo" action:@selector(redo:) keyEquivalent:@"Z"];
    [editMenu addItem:[NSMenuItem separatorItem]];
    [editMenu addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
    [editMenu addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
    [editMenu addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
    [editMenu addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];

    // View Menu (Reload, Fullscreen)
    NSMenuItem *viewMenuItem = [[NSMenuItem alloc] init];
    [mainMenu addItem:viewMenuItem];
    NSMenu *viewMenu = [[NSMenu alloc] initWithTitle:@"View"];
    viewMenuItem.submenu = viewMenu;

    [viewMenu addItemWithTitle:@"Reload" action:@selector(reloadWeb:) keyEquivalent:@"r"];
    [viewMenu addItemWithTitle:@"Toggle Full Screen" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];

    // Window Menu
    NSMenuItem *winMenuItem = [[NSMenuItem alloc] init];
    [mainMenu addItem:winMenuItem];
    NSMenu *winMenu = [[NSMenu alloc] initWithTitle:@"Window"];
    winMenuItem.submenu = winMenu;

    [winMenu addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [winMenu addItemWithTitle:@"Zoom" action:@selector(performZoom:) keyEquivalent:@""];

    [NSApp setMainMenu:mainMenu];
}

- (void)reloadWeb:(id)sender {
    [self.webView reload];
}

- (void)ensureSidecarRunning {
    // Check if sidecar responds on 127.0.0.1:8765
    NSURL *url = [NSURL URLWithString:@"http://127.0.0.1:8765/health"];
    NSURLRequest *req = [NSURLRequest requestWithURL:url cachePolicy:NSURLRequestReloadIgnoringCacheData timeoutInterval:1.0];
    
    NSURLSessionDataTask *task = [[NSURLSession sharedSession] dataTaskWithRequest:req completionHandler:^(NSData *data, NSURLResponse *res, NSError *err) {
        if (err || ((NSHTTPURLResponse *)res).statusCode != 200) {
            NSLog(@"[VidCraft Native] Sidecar not detected on :8765. Spawning background sidecar...");
            [self spawnSidecarProcess];
        } else {
            NSLog(@"[VidCraft Native] Sidecar active on :8765");
        }
    }];
    [task resume];
}

- (void)spawnSidecarProcess {
    NSString *resourcePath = [[NSBundle mainBundle] resourcePath];
    NSString *scriptPath = [resourcePath stringByAppendingPathComponent:@"services/python-sidecar/run.sh"];

    if (![[NSFileManager defaultManager] fileExistsAtPath:scriptPath]) {
        scriptPath = @"/Users/snehashis/Projects/videoai/services/python-sidecar/run.sh";
    }

    if (![[NSFileManager defaultManager] isExecutableFileAtPath:scriptPath]) {
        return;
    }

    NSString *cacheDir = [@"~/Library/Caches/com.vidcraft.studio" stringByExpandingTildeInPath];
    [[NSFileManager defaultManager] createDirectoryAtPath:cacheDir withIntermediateDirectories:YES attributes:nil error:nil];
    NSString *logPath = [cacheDir stringByAppendingPathComponent:@"sidecar.log"];

    self.sidecarTask = [[NSTask alloc] init];
    self.sidecarTask.executableURL = [NSURL fileURLWithPath:@"/bin/bash"];
    self.sidecarTask.arguments = @[scriptPath];
    
    // Redirect output to log file
    [[NSFileManager defaultManager] createFileAtPath:logPath contents:nil attributes:nil];
    NSFileHandle *handle = [NSFileHandle fileHandleForWritingAtPath:logPath];
    if (handle) {
        self.sidecarTask.standardOutput = handle;
        self.sidecarTask.standardError = handle;
    }

    NSError *launchErr = nil;
    [self.sidecarTask launchAndReturnError:&launchErr];
    if (launchErr) {
        NSLog(@"[VidCraft Native] Failed to launch sidecar: %@", launchErr);
    } else {
        NSLog(@"[VidCraft Native] Launched sidecar PID: %d", self.sidecarTask.processIdentifier);
    }
}

#pragma mark - WKUIDelegate

- (void)webView:(WKWebView *)webView runOpenPanelWithParameters:(WKOpenPanelParameters *)parameters initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> * _Nullable URLs))completionHandler {
    NSOpenPanel *panel = [NSOpenPanel openPanel];
    panel.allowsMultipleSelection = parameters.allowsMultipleSelection;
    panel.canChooseDirectories = parameters.allowsDirectories;
    panel.canChooseFiles = YES;
    panel.resolvesAliases = YES;
    
    if (self.window) {
        [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result) {
            if (result == NSModalResponseOK) {
                completionHandler(panel.URLs);
            } else {
                completionHandler(nil);
            }
        }];
    } else {
        NSModalResponse result = [panel runModal];
        if (result == NSModalResponseOK) {
            completionHandler(panel.URLs);
        } else {
            completionHandler(nil);
        }
    }
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {
    return YES;
}

- (void)applicationWillTerminate:(NSNotification *)notification {
    if (self.sidecarTask && [self.sidecarTask isRunning]) {
        [self.sidecarTask terminate];
    }
}

@end

int main(int argc, const char * argv[]) {
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        
        VidCraftAppDelegate *delegate = [[VidCraftAppDelegate alloc] init];
        app.delegate = delegate;
        
        [app run];
    }
    return 0;
}
