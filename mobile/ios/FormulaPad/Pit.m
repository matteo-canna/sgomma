#import <React/RCTEventEmitter.h>
#import <CoreMotion/CoreMotion.h>
#import <CoreHaptics/CoreHaptics.h>
#import <arpa/inet.h>

@interface Pit : RCTEventEmitter <NSNetServiceBrowserDelegate,NSNetServiceDelegate>
@property(nonatomic,strong) NSNetServiceBrowser *browser;
@property(nonatomic,strong) NSMutableSet *services;
@property(nonatomic,strong) CMMotionManager *motion;
@property(nonatomic,strong) CHHapticEngine *engine;
@end

@implementation Pit
RCT_EXPORT_MODULE()
+ (BOOL)requiresMainQueueSetup { return YES; }
- (dispatch_queue_t)methodQueue { return dispatch_get_main_queue(); }
- (NSArray *)supportedEvents { return @[@"mac",@"tilt"]; }
RCT_EXPORT_METHOD(scan:(BOOL)on) {
  [_browser stop];
  for(NSNetService *s in _services) [s stop];
  _services=[NSMutableSet new];
  if(!on) return;
  _browser=[NSNetServiceBrowser new];
  _browser.delegate=self;
  [_browser searchForServicesOfType:@"_formulapad._tcp." inDomain:@"local."];
}
- (void)netServiceBrowser:(NSNetServiceBrowser *)b didFindService:(NSNetService *)s moreComing:(BOOL)more {
  [_services addObject:s]; s.delegate=self; [s resolveWithTimeout:5];
}
- (void)netServiceDidResolveAddress:(NSNetService *)s {
  for(NSData *a in s.addresses){
    const struct sockaddr_in *v=a.bytes;
    if(a.length>=sizeof(*v) && v->sin_family==AF_INET)
      [self sendEventWithName:@"mac" body:[NSString stringWithFormat:@"%s:%ld",inet_ntoa(v->sin_addr),(long)s.port]];
  }
}
RCT_EXPORT_METHOD(tilt:(BOOL)on) {
  [_motion stopDeviceMotionUpdates];
  if(!on) return;
  _motion=[CMMotionManager new]; _motion.deviceMotionUpdateInterval=1.0/60;
  __weak Pit *ref=self;
  [_motion startDeviceMotionUpdatesToQueue:NSOperationQueue.mainQueue withHandler:^(CMDeviceMotion *m,NSError *error){
    if(m) [ref sendEventWithName:@"tilt" body:@(atan2(m.gravity.y,fabs(m.gravity.x)+0.01))];
  }];
}
RCT_EXPORT_METHOD(pulse:(double)strength) {
  if(!CHHapticEngine.capabilitiesForHardware.supportsHaptics) return;
  if(!_engine){ _engine=[[CHHapticEngine alloc] initAndReturnError:nil]; _engine.playsHapticsOnly=YES; _engine.autoShutdownEnabled=YES; }
  [_engine startAndReturnError:nil];
  CHHapticEventParameter *intensity=[[CHHapticEventParameter alloc] initWithParameterID:CHHapticEventParameterIDHapticIntensity value:strength];
  CHHapticEventParameter *sharp=[[CHHapticEventParameter alloc] initWithParameterID:CHHapticEventParameterIDHapticSharpness value:strength];
  CHHapticEvent *event=[[CHHapticEvent alloc] initWithEventType:CHHapticEventTypeHapticTransient parameters:@[intensity,sharp] relativeTime:0];
  CHHapticPattern *pattern=[[CHHapticPattern alloc] initWithEvents:@[event] parameters:@[] error:nil];
  [[_engine createPlayerWithPattern:pattern error:nil] startAtTime:0 error:nil];
}
- (void)invalidate { [_motion stopDeviceMotionUpdates]; [_browser stop]; [_engine stopWithCompletionHandler:nil]; [super invalidate]; }
@end
