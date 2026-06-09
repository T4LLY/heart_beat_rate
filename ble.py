from openant.easy.node import Node
from openant.devices import ANTPLUS_NETWORK_KEY
from openant.devices.heart_rate import HeartRate, HeartRateData
import argparse
from pythonosc import udp_client

class HeartRateMonitor:
    def __init__(self, client, device_id=15457):
        self.client = client
        self.device_id = device_id
        self.prev_rate = 0

    def on_found(self, device):
        print(f"Device {device} found and receiving")

    def on_device_data(self, page: int, page_name: str, data):
        if isinstance(data, HeartRateData):
            if data.heart_rate != self.prev_rate and data.heart_rate > 0:
                #self.client.send_message("/heart_rate", data.heart_rate)
                self.client.send_message("/chatbox/input", [f"心拍数 : {data.heart_rate}", True, False])
                print(f"Heart rate update {data.heart_rate} bpm")
                self.prev_rate = data.heart_rate

    def run(self):
        node = Node()
        node.set_network_key(0x00, ANTPLUS_NETWORK_KEY)
        
        device = HeartRate(node, device_id=self.device_id)
        device.on_found = lambda: self.on_found(device)
        device.on_device_data = self.on_device_data

        try:
            print(f"Starting {device}, press Ctrl-C to finish")
            node.start()
        except KeyboardInterrupt:
            print("Closing ANT+ device...")
        finally:
            device.close_channel()
            node.stop()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--ip", default="127.0.0.1",
                        help="The ip of the OSC server")
    parser.add_argument("--port", type=int, default=9000,
                        help="The port the OSC server is listening on")
    args = parser.parse_args()

    client = udp_client.SimpleUDPClient(args.ip, args.port)
    monitor = HeartRateMonitor(client)
    monitor.run()